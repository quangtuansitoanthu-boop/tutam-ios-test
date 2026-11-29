import XCTest
import UIKit
import Vision

// Audit CI tách mỗi lớp trên runner mới; các phương thức cùng lớp vẫn dùng chung app/quyền.
// Không chỉnh storage hoặc quyền bằng test hook.
class NativeGuestUITestCase: XCTestCase {
    private var evidenceApplication: XCUIApplication?

    override func tearDown() async throws {
        await MainActor.run {
            if let app = evidenceApplication {
                evidence("final-" + name, app: app)
                evidence("system-final-" + name, app: XCUIApplication(bundleIdentifier: "com.apple.springboard"))
            }
            XCUIDevice.shared.orientation = .portrait
        }
        try await super.tearDown()
    }

    @MainActor
    func evidence(_ name: String, app: XCUIApplication) {
        // Lấy snapshot AX trước để WebKit kết thúc cập nhật layout trước ảnh hiển thị tương ứng.
        let tree = XCTAttachment(string: app.debugDescription)
        tree.name = name + "-accessibility"
        tree.lifetime = .keepAlways
        let screenshot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        screenshot.name = name
        screenshot.lifetime = .keepAlways
        add(screenshot)
        add(tree)
    }

    @MainActor
    func launchGuest(retryBlankWebView: Bool = false, startupPromptTimeout: TimeInterval = 15) -> XCUIApplication {
        continueAfterFailure = false
        var blankStartupRelaunchCount = 0
        XCUIDevice.shared.orientation = .portrait
        let app = XCUIApplication()
        evidenceApplication = app
        app.launchArguments = ["-tutam-qa-events", "1", "-AppleLanguages", "(vi)", "-AppleLocale", "vi_VN"]
        app.launch()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 30), "Native WKWebView must load")
        if retryBlankWebView {
            let startupPrompt = startupNotificationPrompt(app)
            let visible = NSPredicate { _, _ in app.links["Cá nhân"].firstMatch.exists || startupPrompt.exists }
            let ready = XCTNSPredicateExpectation(predicate: visible, object: NSObject())
            if XCTWaiter.wait(for: [ready], timeout: 120) != .completed {
                evidence("audio-setup-before-relaunch", app: app)
                XCTAssertFalse(app.webViews.firstMatch.buttons.firstMatch.exists,
                               "A rendered page with unexpected controls must remain visible for diagnosis")
                blankStartupRelaunchCount = 1
                print("[TutamQAStartup] phase=blank relaunchCount=1")
                app.terminate()
                app.launch()
                let retried = XCTNSPredicateExpectation(predicate: visible, object: NSObject())
                XCTAssertEqual(XCTWaiter.wait(for: [retried], timeout: 120), .completed,
                               "The simulator WebView must reach startup UI before testing playback")
            }
        }
        waitForStartupCoverToClear(app)
        deferStartupNotificationPrompt(app, timeout: startupPromptTimeout)
        let personalTab = app.links["Cá nhân"].firstMatch
        if !personalTab.waitForExistence(timeout: 20) { deferStartupNotificationPrompt(app) }
        XCTAssertTrue(personalTab.waitForExistence(timeout: 10), "Native app must finish rendering its navigation")
        if retryBlankWebView {
            print("[TutamQAStartup] ready=true relaunchCount=\(blankStartupRelaunchCount)")
        }
        return app
    }

    @MainActor
    private func copyingControlSnapshots(_ app: XCUIApplication) -> [(element: XCUIElement, snapshot: XCUIElementSnapshot)]? {
        let obsoleteLabels = ["Cuộn liên tục", "Trang gõ", "Trang gõ trước", "Trang gõ sau"]
        let candidates = app.descendants(matching: .any).matching(NSPredicate(
            format: "label == %@ OR label BEGINSWITH %@ OR label BEGINSWITH %@ OR label IN %@",
            "Tự gõ bản chép của bạn", "Phông chữ: ", "Cỡ chữ bản chép: ", obsoleteLabels as NSArray
        )).allElementsBoundByAccessibilityElement
        var controls: [(element: XCUIElement, snapshot: XCUIElementSnapshot)] = []
        for candidate in candidates {
            do {
                controls.append((element: candidate, snapshot: try candidate.snapshot()))
            } catch {
                XCTFail("Phải đọc được snapshot của từng control chép kinh đã resolve")
                return nil
            }
        }
        return controls
    }

    @MainActor
    func assertNativeCopyingContinuousDefault(_ app: XCUIApplication, phase: String, closeTools: Bool = false) -> Bool {
        let keyboardClosedAtStart = !app.keyboards.firstMatch.exists
        XCTAssertTrue(keyboardClosedAtStart)
        let tools = app.buttons.matching(NSPredicate(format: "label == %@", "Tùy chọn")).allElementsBoundByAccessibilityElement
        guard tools.count == 1, tools[0].isEnabled, tools[0].isHittable else {
            evidence(phase + "-missing-editor-tools", app: app)
            XCTFail("Phải mở được tùy chọn editor thực trước khi kiểm tra control bị ẩn trên mobile")
            return false
        }
        tools[0].tap()
        guard let controls = copyingControlSnapshots(app) else { return false }
        let viewport = app.frame
        let snapshots = controls.map { $0.snapshot }
        let editors = snapshots.filter { $0.elementType == .textView && $0.label == "Tự gõ bản chép của bạn" }
        let fonts = snapshots.filter { $0.elementType == .other && $0.label.hasPrefix("Phông chữ: ") }
        let sizes = snapshots.filter { $0.elementType == .other && $0.label.hasPrefix("Cỡ chữ bản chép: ") }
        let obsoleteLabels = ["Cuộn liên tục", "Trang gõ", "Trang gõ trước", "Trang gõ sau"]
        let obsolete = snapshots.filter { obsoleteLabels.contains($0.label) }.map { $0.label }
        let editorVisible = editors.count == 1 && editors[0].frame.width > 0 && editors[0].frame.height > 0 &&
            viewport.intersects(editors[0].frame)
        let toolsVisible = fonts.count == 1 && sizes.count == 1 &&
            viewport.contains(fonts[0].frame) && viewport.contains(sizes[0].frame)
        XCTAssertTrue(editorVisible, "Editor cuộn mặc định phải có vùng hiển thị thực")
        XCTAssertTrue(toolsVisible, "Phải thấy công cụ font/cỡ chữ thật; không suy nút mode vắng chỉ vì bảng công cụ đang đóng")
        XCTAssertTrue(obsolete.isEmpty, "Mobile mặc định cuộn liên tục và không có nút mode/pager")
        let note = XCTAttachment(string: "default=continuous\neditorVisible=\(editorVisible)\ntoolsVisible=\(toolsVisible)\nmodeOrPager=\(obsolete)\nKhông đọc state ẩn hoặc chạm control ẩn.")
        note.name = phase + "-continuous-default-ui"
        note.lifetime = .keepAlways
        add(note)
        if closeTools {
            let close = app.buttons.matching(NSPredicate(format: "label == %@", "Thu gọn")).allElementsBoundByAccessibilityElement
            guard close.count == 1, close[0].isEnabled, close[0].isHittable else {
                XCTFail("Phải đóng được công cụ editor bằng nút hiện có")
                return false
            }
            close[0].tap()
        }
        let keyboardClosedAtEnd = !app.keyboards.firstMatch.exists
        XCTAssertTrue(keyboardClosedAtEnd)
        return keyboardClosedAtStart && editorVisible && toolsVisible && obsolete.isEmpty && keyboardClosedAtEnd
    }

    @MainActor
    func copyingEditorDisplaySelection(_ app: XCUIApplication) -> [String]? {
        guard let controls = copyingControlSnapshots(app) else { return nil }
        let fonts = controls.filter { $0.snapshot.elementType == .other && $0.snapshot.label.hasPrefix("Phông chữ: ") }
        let sizes = controls.filter { $0.snapshot.elementType == .other && $0.snapshot.label.hasPrefix("Cỡ chữ bản chép: ") }
        guard fonts.count == 1, sizes.count == 1,
              fonts[0].snapshot.isEnabled, fonts[0].element.isHittable,
              sizes[0].snapshot.isEnabled, sizes[0].element.isHittable else {
            XCTFail("Phải đọc được đúng hai lựa chọn font/cỡ chữ thực đang hiển thị")
            return nil
        }
        // Selector labels prove the selected settings, not the rasterized glyph font.
        return [fonts[0].snapshot.label, sizes[0].snapshot.label]
    }

    @MainActor
    func captureCopyingDisplayBeforeGhost(_ app: XCUIApplication, phase: String) -> [String]? {
        guard assertNativeCopyingContinuousDefault(app, phase: phase),
              let selected = copyingEditorDisplaySelection(app) else { return nil }
        let close = app.buttons.matching(NSPredicate(format: "label == %@", "Thu gọn")).allElementsBoundByAccessibilityElement
        guard close.count == 1, close[0].isEnabled, close[0].isHittable else {
            XCTFail("Phải thu gọn đúng công cụ bản chép trước khi kiểm tra Chữ mờ")
            return nil
        }
        close[0].tap()
        let collapsedTools = app.buttons.matching(NSPredicate(format: "label == %@", "Tùy chọn")).allElementsBoundByAccessibilityElement
        guard collapsedTools.count == 1 else {
            XCTFail("Công cụ bản chép phải thu gọn bằng nút thực")
            return nil
        }
        return selected
    }

    @MainActor
    func assertCopyingReferencePanel(_ app: XCUIApplication, visible: Bool) {
        let labels = ["Kinh mẫu", "Mục lục", "Tùy chọn kinh mẫu", "Tự gõ bản chép của bạn"]
        let candidates = app.descendants(matching: .any).matching(NSPredicate(
            format: "label BEGINSWITH %@ OR label IN %@", "Nội dung kinh mẫu", labels as NSArray
        )).allElementsBoundByAccessibilityElement
        var documents: [XCUIElement] = []
        var headings: [XCUIElementSnapshot] = []
        var contents: [(element: XCUIElement, snapshot: XCUIElementSnapshot)] = []
        var tools: [(element: XCUIElement, snapshot: XCUIElementSnapshot)] = []
        var editors: [(element: XCUIElement, snapshot: XCUIElementSnapshot)] = []
        for candidate in candidates {
            if candidate.label.hasPrefix("Nội dung kinh mẫu") {
                if candidate.elementType == .other { documents.append(candidate) }
                continue
            }
            do {
                let snapshot = try candidate.snapshot()
                if snapshot.elementType == .other && snapshot.label == "Kinh mẫu" { headings.append(snapshot) }
                if snapshot.elementType == .other && snapshot.label == "Mục lục" { contents.append((candidate, snapshot)) }
                if snapshot.elementType == .button && snapshot.label == "Tùy chọn kinh mẫu" { tools.append((candidate, snapshot)) }
                if snapshot.elementType == .textView && snapshot.label == "Tự gõ bản chép của bạn" { editors.append((candidate, snapshot)) }
            } catch {
                XCTFail("Phải đọc được từng control panel kinh mẫu đã resolve")
                return
            }
        }
        if visible {
            let present = documents.count == 1 && headings.count == 1 && contents.count == 1 && tools.count == 1
            // Read only the document's frame; its full scripture contents are checked separately.
            let panelVisible = present && documents[0].frame.height > 0
                && contents[0].snapshot.isEnabled && tools[0].snapshot.isEnabled
            XCTAssertTrue(panelVisible, "Tắt Chữ mờ phải hiện lại toàn bộ kinh mẫu và công cụ")
            guard panelVisible else { return }
            XCTAssertTrue(contents[0].element.isHittable)
            XCTAssertTrue(tools[0].element.isHittable)
        } else {
            XCTAssertTrue(documents.isEmpty && headings.isEmpty && contents.isEmpty && tools.isEmpty,
                          "Bật Chữ mờ phải ẩn hẳn tiêu đề, mục lục, công cụ và nội dung kinh mẫu")
        }
        XCTAssertEqual(editors.count, 1, "Bật/tắt Chữ mờ phải giữ một editor thực")
        guard editors.count == 1 else { return }
        XCTAssertTrue(editors[0].snapshot.isEnabled && editors[0].element.isHittable,
                      "Editor phải dùng được sau khi bật/tắt toàn bộ panel kinh mẫu")
    }


    @MainActor
    func waitUntil(_ message: String, timeout: TimeInterval = 15, _ condition: @escaping () -> Bool) {
        let ready = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in condition() }, object: NSObject())
        XCTAssertEqual(XCTWaiter.wait(for: [ready], timeout: timeout), .completed, message)
    }

    @MainActor
    func startupNotificationPrompt(_ app: XCUIApplication) -> XCUIElement {
        // iOS can change the generated dialog role's language after a cold deep link.
        // Match the app-owned name while keeping the role suffix outside the contract.
        return app.webViews.firstMatch.otherElements.matching(NSPredicate(
            format: "label BEGINSWITH %@ OR label BEGINSWITH %@",
            "Thông báo tu tập,", "Practice notifications,"
        )).firstMatch
    }

    @MainActor
    func waitForStartupCoverToClear(_ app: XCUIApplication) {
        let web = app.webViews.firstMatch
        let status = web.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Ứng dụng Tu tập Phật pháp")).firstMatch
        let loading = web.staticTexts.matching(NSPredicate(format: "label IN %@", ["Đang tải ứng dụng...", "Loading app..."] as NSArray)).firstMatch
        let prompt = startupNotificationPrompt(app)
        let personal = app.links["Cá nhân"].firstMatch
        waitUntil("The actual loading artwork must clear before touching the rendered app", timeout: 60) {
            app.state == .runningForeground && (personal.exists || prompt.exists) && !status.exists && !loading.exists
        }
    }

    @MainActor
    func deferStartupNotificationPrompt(_ app: XCUIApplication, timeout: TimeInterval = 0) {
        let prompt = startupNotificationPrompt(app)
        guard prompt.exists || (timeout > 0 && prompt.waitForExistence(timeout: timeout)) else { return }
        let later = prompt.buttons.matching(NSPredicate(
            format: "label IN %@", ["Để sau", "Maybe later"] as NSArray
        )).firstMatch
        XCTAssertTrue(later.waitForExistence(timeout: 5) && later.isHittable,
                      "The app's startup notification dialog must allow users to continue")
        var previousFrame: CGRect?
        let readinessStarted = Date()
        var readinessTrace: [String] = []
        let readiness = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            let pollStartedSeconds = Date().timeIntervalSince(readinessStarted)
            let snapshot = try? later.snapshot()
            let frame: CGRect = snapshot?.frame ?? .zero
            let foreground = app.state == .runningForeground
            let viewport = app.frame
            let promptFrame = prompt.frame
            let hittable = later.isHittable
            let exists = snapshot != nil
            let positiveWidth = frame.width > 0
            let positiveHeight = frame.height > 0
            let viewportContains = viewport.contains(frame)
            let promptContains = promptFrame.contains(frame)
            let stableFrame = previousFrame == frame
            let ready = foreground && exists && positiveWidth && positiveHeight
                && viewportContains && promptContains && hittable && stableFrame
            var trace = "pollStartedSeconds=\(pollStartedSeconds) elapsedSeconds=\(Date().timeIntervalSince(readinessStarted))"
            trace += " frame=\(frame.origin.x),\(frame.origin.y),\(frame.width),\(frame.height)"
            trace += " viewport=\(viewport.origin.x),\(viewport.origin.y),\(viewport.width),\(viewport.height)"
            trace += " promptFrame=\(promptFrame.origin.x),\(promptFrame.origin.y),\(promptFrame.width),\(promptFrame.height)"
            trace += " foreground=\(foreground) snapshotExists=\(exists) positiveWidth=\(positiveWidth) positiveHeight=\(positiveHeight)"
            trace += " viewportContains=\(viewportContains) promptContains=\(promptContains) hittable=\(hittable) stableFrame=\(stableFrame) ready=\(ready)"
            readinessTrace.append(trace)
            previousFrame = frame
            return ready
        }, object: NSObject())
        let readinessResult = XCTWaiter.wait(for: [readiness], timeout: 15)
        readinessTrace.append("elapsedSeconds=\(Date().timeIntervalSince(readinessStarted)) waitCompleted=\(readinessResult == .completed)")
        let readinessEvidence = XCTAttachment(string: readinessTrace.joined(separator: "\n"))
        readinessEvidence.name = "startup-notification-readiness"
        readinessEvidence.lifetime = .keepAlways
        add(readinessEvidence)
        XCTAssertEqual(readinessResult, .completed,
                       "The Later button must settle inside the foreground notification dialog")
        guard readinessResult == .completed else { return }
        later.tap()
        let dismissed = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in !prompt.exists }, object: NSObject())
        if XCTWaiter.wait(for: [dismissed], timeout: 3) == .timedOut && prompt.exists && later.isHittable {
            // WebKit can cancel the first touch before it generates a click.
            evidence("startup-notification-still-visible", app: app)
            later.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        }
        waitUntil("The app's notification dialog must close after choosing later") { !prompt.exists }
    }

    @MainActor
    func openNativeLink(_ url: URL, app: XCUIApplication) {
        XCUIDevice.shared.system.open(url)
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let prompt = springboard.alerts.firstMatch
        let open = prompt.buttons.matching(NSPredicate(format: "label IN %@", ["Open", "Mở"] as NSArray)).firstMatch
        if open.waitForExistence(timeout: 6) {
            let appName = NSPredicate(format: "label CONTAINS[cd] %@", "Tu tập")
            XCTAssertTrue(prompt.label.localizedCaseInsensitiveContains("Tu tập")
                          || prompt.staticTexts.matching(appName).firstMatch.exists,
                          "The Open action must belong to the system confirmation for Tu tập")
            XCTAssertTrue(open.isHittable)
            open.tap()
            waitUntil("The system confirmation for Tu tập must close after choosing Open") { !prompt.exists }
        }
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15), "The system must deliver the URL to Tu tập")
    }

    @MainActor
    func allowExpectedNotificationPermission(_ app: XCUIApplication, required: Bool = true) {
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let expected = NSPredicate(format: "label CONTAINS[cd] %@ AND (label CONTAINS[cd] %@ OR label CONTAINS[cd] %@)", "Tu tập", "notification", "thông báo")
        let system = springboard.alerts.matching(expected).firstMatch
        let local = app.alerts.matching(expected).firstMatch
        // Không cố định owner sau lần chờ đầu: iOS có thể xuất alert SpringBoard trễ hơn cây AX app.
        if required {
            waitUntil("Fresh install must expose this app's actual notification authorization alert", timeout: 30) { system.exists || local.exists }
        } else {
            let offered = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in system.exists || local.exists }, object: NSObject())
            guard XCTWaiter.wait(for: [offered], timeout: 6) == .completed else { return }
        }
        let alert = system.exists ? system : local
        let words = ([alert.label] + alert.staticTexts.allElementsBoundByIndex.map { $0.label }).joined(separator: " ").lowercased()
        XCTAssertTrue(words.contains("tu tập") && (words.contains("notification") || words.contains("thông báo")), "Only this app's notification permission may be granted")
        let allow = alert.buttons.matching(NSPredicate(format: "label IN %@", ["Allow", "Cho phép", "Cho Phép"] as NSArray)).firstMatch
        XCTAssertTrue(allow.waitForExistence(timeout: 5), "Expected exact affirmative notification permission button inside the verified alert")
        allow.tap()
        waitUntil("Accepted notification permission dialog must dismiss") { !alert.exists }
    }

    @MainActor
    func insideViewport(_ element: XCUIElement, viewport: CGRect) -> Bool {
        guard element.exists else { return false }
        let frame = element.frame
        return frame.width > 0 && frame.height > 0 && viewport.contains(frame) && element.isHittable
    }

    @MainActor
    func insideViewport(_ element: XCUIElement, app: XCUIApplication) -> Bool {
        insideViewport(element, viewport: app.frame)
    }

    @MainActor
    func dismissPracticeSyncNotice(_ app: XCUIApplication) {
        // Chỉ xử lý banner công phu đã lưu, không chạm các nút Để sau của hướng dẫn/thông báo tài khoản.
        let message = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Đã lưu trên thiết bị. Đăng nhập lại để đồng bộ công phu.")).firstMatch
        guard message.exists else { return }
        let viewport = app.frame
        let noticeFrame = message.frame
        guard viewport.intersects(noticeFrame) else { return }
        let candidates = app.buttons.matching(identifier: "Để sau").allElementsBoundByIndex
        if let later = candidates.first(where: {
            let frame = $0.frame
            return frame.width > 0 && frame.height > 0 && viewport.contains(frame) &&
                frame.minY >= noticeFrame.minY && frame.minY <= noticeFrame.maxY + 100 &&
                frame.midX >= noticeFrame.minX && frame.midX <= noticeFrame.maxX && $0.isHittable
        }) {
            later.tap()
            waitUntil("Dismissed practice-sync notice must disappear") { !message.exists }
        }
    }

    @MainActor
    func reveal(_ element: XCUIElement, app: XCUIApplication) {
        // WKWebView có thể chưa đưa control ngoài màn hình vào AX; phải tìm bằng cuộn trước khi kết luận thiếu.
        var viewport = app.frame
        let dialog = app.otherElements.matching(NSPredicate(format: "label ENDSWITH %@ OR label ENDSWITH %@", "hộp thoại web", "web dialog")).firstMatch
        if dialog.exists {
            // aria-modal ẩn cây AX phía sau; chỉ dùng khung dialog, không truy vấn footer nền.
            viewport = viewport.intersection(dialog.frame)
        } else {
            let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Điều hướng nhanh", "Quick navigation")).firstMatch
            if navigation.exists {
                let frame = navigation.frame
                if frame.width > 0 && frame.minY > viewport.midY && frame.minY < viewport.maxY {
                    // WebKit có thể báo hittable cho nội dung nằm dưới thanh điều hướng fixed.
                    viewport.size.height = frame.minY - viewport.minY
                }
            }
        }
        let keyboard = app.keyboards.firstMatch
        if keyboard.exists {
            let frame = keyboard.frame
            if frame.width > 0 && frame.minY > viewport.minY {
                viewport.size.height = min(viewport.maxY, frame.minY) - viewport.minY
                let toolbar = app.toolbars.firstMatch
                if toolbar.exists {
                    let bar = toolbar.frame
                    if bar.height > 0 && bar.minY > viewport.minY && bar.maxY <= frame.minY {
                        viewport.size.height = min(viewport.maxY, bar.minY) - viewport.minY
                    }
                }
            }
        }
        var gestureTrace: [String] = []
        defer {
            if !gestureTrace.isEmpty {
                let trace = XCTAttachment(string: gestureTrace.joined(separator: "\n"))
                trace.name = "bounded-reveal-gesture-frames"
                trace.lifetime = .keepAlways
                add(trace)
            }
        }
        func dragContent(up: Bool, attempt: Int) -> Bool {
            let appFrame = app.frame
            let webFrame = app.webViews.firstMatch.frame
            var content = viewport.intersection(appFrame).intersection(webFrame)
            var headerFrame = CGRect.zero
            if dialog.exists {
                content = content.intersection(dialog.frame)
            } else {
                // Tên app giữ nguyên ở VI/EN; hậu tố role do WebKit dịch.
                let header = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Tu Tập Phật Pháp,")).firstMatch
                if header.exists {
                    headerFrame = header.frame
                    if headerFrame.width > 0 && headerFrame.minY <= content.minY &&
                        headerFrame.maxY > content.minY && headerFrame.maxY < content.maxY {
                        let bottom = content.maxY
                        content.origin.y = headerFrame.maxY
                        content.size.height = bottom - content.minY
                    }
                }
            }
            guard !content.isNull && content.width > 0 && content.height > 0 else {
                gestureTrace.append("attempt=\(attempt); direction=\(up ? "up" : "down"); app=\(appFrame); web=\(webFrame); viewport=\(viewport); content=\(content); no safe intersection")
                XCTFail("The scroll gesture needs a visible WebView intersection")
                return false
            }
            let safe = content.insetBy(dx: min(44, content.width / 4), dy: min(44, content.height / 4))
            let upper = CGPoint(x: safe.midX, y: safe.minY + safe.height * 0.2)
            let lower = CGPoint(x: safe.midX, y: safe.minY + safe.height * 0.8)
            let from = up ? lower : upper
            let to = up ? upper : lower
            gestureTrace.append("attempt=\(attempt); direction=\(up ? "up" : "down"); app=\(appFrame); web=\(webFrame); viewport=\(viewport); header=\(headerFrame); content=\(content); safe=\(safe); from=\(from); to=\(to)")
            XCTAssertTrue(content.contains(from) && content.contains(to), "Both drag endpoints must stay inside visible content")
            let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
            let start = origin.withOffset(CGVector(dx: from.x - appFrame.minX, dy: from.y - appFrame.minY))
            let end = origin.withOffset(CGVector(dx: to.x - appFrame.minX, dy: to.y - appFrame.minY))
            start.press(forDuration: 0.1, thenDragTo: end)
            return true
        }
        for attempt in 0..<14 {
            if element.exists {
                let frame = element.frame
                if frame.width > 0 && frame.height > 0 {
                    if viewport.contains(frame) && element.isHittable { return }
                    if !dragContent(up: frame.midY >= viewport.midY, attempt: attempt) { break }
                    continue
                }
            }
            if !dragContent(up: attempt < 7, attempt: attempt) { break }
        }
        evidence("unreachable-control", app: app)
        XCTAssertTrue(element.exists, "Expected actual native accessibility control after bounded scroll search")
        XCTAssertTrue(insideViewport(element, viewport: viewport), "Control must be visible and reachable inside the native viewport")
    }

    @MainActor
    func tap(_ element: XCUIElement, app: XCUIApplication) {
        reveal(element, app: app)
        element.tap()
    }

    @MainActor
    func homeLoginReady(_ element: XCUIElement, app: XCUIApplication) -> Bool {
        reveal(element, app: app)
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        var capturedInterruption = false
        var previousFrame: CGRect?
        var ready = false
        waitUntil("Home login requires an unobstructed, stable native control") {
            let visibleBanner = springboard.descendants(matching: .any)
                .matching(identifier: "NotificationShortLookView").allElementsBoundByIndex.contains {
                    let frame = $0.frame
                    return frame.width > 0 && frame.height > 0 && app.frame.intersects(frame)
                }
            if visibleBanner {
                if !capturedInterruption {
                    self.evidence("home-login-system-interruption", app: springboard)
                    capturedInterruption = true
                }
                previousFrame = nil
                return false
            }
            guard self.insideViewport(element, app: app), element.isEnabled else {
                previousFrame = nil
                return false
            }
            let frame = element.frame
            ready = previousFrame == frame
            previousFrame = frame
            return ready
        }
        return ready
    }

    @MainActor
    func navigate(_ label: String, app: XCUIApplication, captureNavigationEvidence: Bool = true) {
        deferStartupNotificationPrompt(app)
        dismissPracticeSyncNotice(app)
        let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Điều hướng nhanh", "Quick navigation")).firstMatch
        XCTAssertTrue(navigation.waitForExistence(timeout: 20), "Bottom tab tap must belong to the actual navigation group")
        let links = navigation.links.matching(identifier: label)
        XCTAssertTrue(links.firstMatch.waitForExistence(timeout: 20), "Bottom navigation must expose \(label)")
        let viewport = app.frame
        let footer = navigation.frame
        let visible = links.allElementsBoundByIndex.compactMap { element -> (XCUIElement, CGRect)? in
            let frame = element.frame
            return frame.width > 0 && frame.height > 0 && viewport.contains(frame) && footer.contains(frame) ? (element, frame) : nil
        }
        guard visible.count == 1, let tab = visible.first?.0 else {
            evidence("missing-bottom-tab-" + label, app: app)
            XCTFail("Expected one visible link inside the actual bottom navigation: \(label)")
            return
        }
        if captureNavigationEvidence { evidence("navigation-before-" + label, app: app) }
        let targetViewport = app.frame
        let navigationFrame = navigation.frame
        let labelFrame = tab.frame
        let target = CGPoint(x: labelFrame.midX, y: (navigationFrame.minY + labelFrame.minY) / 2)
        guard navigationFrame.contains(labelFrame), navigationFrame.contains(target), targetViewport.contains(target) else {
            evidence("invalid-bottom-tab-icon-target-" + label, app: app)
            XCTFail("Visible footer icon target must lie inside its actual navigation group")
            return
        }
        // Một lần chạm bằng cử chỉ tap của SDK; không lặp tap để vượt kiểm tra đích đến.
        app.coordinate(withNormalizedOffset: CGVector(dx: (target.x - targetViewport.minX) / targetViewport.width, dy: (target.y - targetViewport.minY) / targetViewport.height)).tap()
        let marker: XCUIElement
        switch label {
        case "Trang chủ": marker = app.buttons["Tạo ảnh"].firstMatch
        case "Cá nhân": marker = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Cài đặt ứng dụng ")).firstMatch
        case "Kinh sách": marker = app.staticTexts["Kho Kinh Sách"].firstMatch
        case "Pháp thoại": marker = app.searchFields["Tìm kiếm album..."].firstMatch
        case "Tu tập": marker = app.otherElements["Không gian Tu Tập"].firstMatch
        default:
            XCTFail("Missing destination contract for tested navigation tab \(label)")
            return
        }
        if !marker.waitForExistence(timeout: 30) {
            evidence("navigation-first-tap-failed-" + label, app: app)
            // Chỉ chẩn đoán touch/hover: dù lần hai tới đích, yêu cầu một lần chạm vẫn FAIL.
            let diagnosticViewport = app.frame
            let diagnosticFooter = navigation.frame
            let diagnosticLabel = tab.frame
            let diagnosticPoint = CGPoint(x: diagnosticLabel.midX, y: (diagnosticFooter.minY + diagnosticLabel.minY) / 2)
            if diagnosticLabel.width > 0 && diagnosticLabel.height > 0 &&
                diagnosticFooter.contains(diagnosticLabel) && diagnosticFooter.contains(diagnosticPoint) && diagnosticViewport.contains(diagnosticPoint) {
                app.coordinate(withNormalizedOffset: CGVector(dx: (diagnosticPoint.x - diagnosticViewport.minX) / diagnosticViewport.width,
                    dy: (diagnosticPoint.y - diagnosticViewport.minY) / diagnosticViewport.height)).tap()
                let reachedAfterDiagnosticTap = marker.waitForExistence(timeout: 10)
                evidence("navigation-diagnostic-second-tap-\(reachedAfterDiagnosticTap ? "reached" : "missing")-" + label, app: app)
            } else {
                evidence("navigation-diagnostic-second-tap-invalid-geometry-" + label, app: app)
            }
            XCTFail("Native tab must reach its actual destination after one tap; diagnostic second tap cannot satisfy this requirement")
            return
        }
        if captureNavigationEvidence { evidence("navigation-after-" + label, app: app) }
    }

    @MainActor
    func openSettings(_ app: XCUIApplication, captureNavigationEvidence: Bool = true) {
        let master = app.switches["Bật thông báo nhắc nhở tu tập"].firstMatch
        // Quay lại từ Notification Center vẫn ở settings; bấm lại tab hiện tại không xóa query tab=settings.
        if master.exists {
            let frame = master.frame
            if frame.width > 0 && frame.height > 0 { return }
        }
        navigate("Cá nhân", app: app, captureNavigationEvidence: captureNavigationEvidence)
        let settings = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Cài đặt ứng dụng")).firstMatch
        tap(settings, app: app)
        reveal(master, app: app)
        XCTAssertTrue(app.switches["Bật thông báo nhắc nhở tu tập"].firstMatch.waitForExistence(timeout: 20))
    }

    @MainActor
    func openAppearance(_ app: XCUIApplication) {
        let motion = app.switches["Hiệu ứng chuyển động"].firstMatch
        if !motion.exists || motion.frame.width == 0 || motion.frame.height == 0 {
            let summary = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@ AND label != %@", "Giao diện & ngôn ngữ ", "Giao diện & ngôn ngữ")).firstMatch
            tap(summary, app: app)
        }
        reveal(motion, app: app)
    }

    @MainActor
    func labelledToggle(_ label: String, app: XCUIApplication) -> XCUIElement {
        // WebKit exposes aria-pressed controls as Switch on some iOS versions.
        let toggle = app.switches[label].firstMatch
        return toggle.exists ? toggle : app.buttons[label].firstMatch
    }

    @MainActor
    func checked(_ element: XCUIElement) -> Bool? {
        let value = element.value
        if let text = value as? String {
            if ["1", "true"].contains(text.lowercased()) { return true }
            if ["0", "false"].contains(text.lowercased()) { return false }
        }
        return (value as? NSNumber)?.boolValue
    }

    @MainActor
    func setMotion(_ enabled: Bool, app: XCUIApplication) {
        let toggle = app.switches["Hiệu ứng chuyển động"].firstMatch
        reveal(toggle, app: app)
        XCTAssertNotNil(checked(toggle), "Actual motion switch must expose checked state")
        if checked(toggle) != enabled { toggle.tap() }
        waitUntil("Motion switch must reflect requested state") { self.checked(toggle) == enabled }
    }

    @MainActor
    func revealContentControl(_ card: XCUIElement, app: XCUIApplication) {
        func contentViewport(_ frame: CGRect) -> CGRect? {
            let chromeTolerance: CGFloat = 2
            guard frame.width.isFinite && frame.height.isFinite && frame.minX.isFinite && frame.minY.isFinite,
                  frame.width > 0 && frame.height > 0 else { return nil }
            let headers = app.otherElements.matching(NSPredicate(format: "label == %@ OR label == %@ OR label == %@ OR label == %@ OR label == %@ OR label == %@", "biểu ngữ", "banner", "Tu tập Phật pháp, điều hướng", "Tu Tập Phật Pháp, điều hướng", "Tu tập Phật pháp, navigation", "Tu Tập Phật Pháp, navigation")).allElementsBoundByIndex
            var headerFrame: CGRect?
            for header in headers {
                let bounds: CGRect = header.frame
                let visible = bounds.width > 0 && bounds.height > 0 && bounds.intersects(frame)
                let aligned = bounds.minX >= frame.minX - chromeTolerance && bounds.maxX <= frame.maxX + chromeTolerance
                let atTop = bounds.minY <= frame.minY + chromeTolerance && bounds.maxY > frame.minY && bounds.maxY < frame.midY
                if visible && aligned && atTop {
                    headerFrame = bounds
                    break
                }
            }
            guard let headerFrame = headerFrame else { return nil }
            let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Điều hướng nhanh", "Quick navigation")).firstMatch
            guard navigation.exists else { return nil }
            let footer = navigation.frame
            let clippedFooter = footer.intersection(frame)
            // Chỉ phần footer thật sự nhìn thấy giới hạn vùng kéo; đáy AX có thể vượt safe area của app.
            guard footer.width > 0 && footer.height > 0 && footer.intersects(frame),
                  footer.minX >= frame.minX - chromeTolerance && footer.maxX <= frame.maxX + chromeTolerance,
                  clippedFooter.width > 0 && clippedFooter.height >= 44,
                  clippedFooter.minY > frame.midY && clippedFooter.minY < frame.maxY else { return nil }
            let clippedHeader = headerFrame.intersection(frame)
            guard clippedHeader.width > 0 && clippedHeader.height > 0 else { return nil }
            let top = clippedHeader.maxY
            let bottom = clippedFooter.minY
            guard bottom > top else { return nil }
            return CGRect(x: frame.minX, y: top, width: frame.width, height: bottom - top)
        }
        for attempt in 0..<14 {
            // Chỉ dùng chung scalar trong lượt này; sau mỗi cử chỉ vòng lặp đọc AX mới.
            let frame = app.frame
            guard let viewport = contentViewport(frame) else {
                evidence("missing-content-control-chrome", app: app)
                XCTFail("Content control scrolling requires actual header and footer accessibility frames")
                return
            }
            let margin = min(CGFloat(12), viewport.height * 0.05)
            var delta: CGFloat
            let bounds = card.exists ? card.frame : .zero
            if bounds.width > 0 && bounds.height > 0 {
                guard viewport.height >= bounds.height && viewport.width >= bounds.width else {
                    evidence("oversized-content-control", app: app)
                    XCTFail("Whole control must fit the measured content viewport before scrolling")
                    return
                }
                if viewport.contains(bounds) && card.isHittable { return }
                if bounds.maxY > viewport.maxY { delta = bounds.maxY - viewport.maxY + margin }
                else if bounds.minY < viewport.minY { delta = bounds.minY - viewport.minY - margin }
                else { continue }
            } else {
                delta = viewport.height * (attempt < 7 ? 0.25 : -0.25)
            }
            // Kéo ngắn trong vùng nội dung thật; giữ cuối cử chỉ để không văng qua thẻ.
            let limit = viewport.height * 0.5
            delta = max(-limit, min(limit, delta))
            let x = bounds.width > 0 ? min(viewport.maxX - margin, max(viewport.minX + margin, bounds.midX)) : viewport.midX
            let start = app.coordinate(withNormalizedOffset: CGVector(dx: (x - frame.minX) / frame.width, dy: (viewport.midY + delta / 2 - frame.minY) / frame.height))
            let end = app.coordinate(withNormalizedOffset: CGVector(dx: (x - frame.minX) / frame.width, dy: (viewport.midY - delta / 2 - frame.minY) / frame.height))
            start.press(forDuration: 0.1, thenDragTo: end, withVelocity: .slow, thenHoldForDuration: 0.1)
        }
        if let viewport = contentViewport(app.frame), card.exists, viewport.contains(card.frame), card.isHittable { return }
        evidence("unreachable-content-control", app: app)
        XCTAssertTrue(card.exists, "Content control must exist after bounded content scrolling")
        if let viewport = contentViewport(app.frame) {
            XCTAssertTrue(insideViewport(card, viewport: viewport), "Whole control must fit between the actual header and footer")
            XCTAssertTrue(card.isHittable, "Content control must receive the single real tap")
        } else {
            XCTFail("Content chrome must remain measurable after scrolling")
        }
    }

    @MainActor
    func openRosaryFromCatalog(_ app: XCUIApplication) {
        dismissPracticeSyncNotice(app)
        let card = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Lần tràng hạt")).firstMatch
        revealContentControl(card, app: app)
        tap(card, app: app)
        let start = app.buttons["Bắt đầu 🙏"].firstMatch
        tap(start, app: app)
        XCTAssertTrue(app.buttons["Quay lại tu tập"].firstMatch.waitForExistence(timeout: 15))
    }

    @MainActor
    func rosaryCount(_ app: XCUIApplication) -> Int {
        let numbers = app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "^[0-9]+$"))
        XCTAssertEqual(numbers.count, 1, "Actual rosary counter must be uniquely exposed")
        guard let count = Int(numbers.firstMatch.label) else { XCTFail("Rosary counter must be numeric"); return -1 }
        return count
    }

    @MainActor
    func librarySearch(_ app: XCUIApplication) -> XCUIElement {
        let field = app.searchFields["Tìm kiếm bài viết"].firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 20))
        reveal(field, app: app)
        return field
    }

    @MainActor
    func rotate(_ orientation: UIDeviceOrientation, app: XCUIApplication) {
        XCUIDevice.shared.orientation = orientation
        var previousAppFrame: CGRect?
        var previousScreenSize: CGSize?
        waitUntil("Native viewport must complete rotation") {
            // Chờ cả màn hình vật lý và khung app đúng hướng, ổn định trong cùng ngân sách15giây.
            let size = XCUIScreen.main.screenshot().image.size
            let frame = app.frame
            let physicalMatches = orientation == .portrait ? size.height > size.width : size.width > size.height
            let appMatches = orientation == .portrait ? frame.height > frame.width : frame.width > frame.height
            let stable = previousAppFrame == frame && previousScreenSize == size
            previousAppFrame = frame
            previousScreenSize = size
            return physicalMatches && appMatches && frame.width > 0 && frame.height > 0 && stable
        }
    }
}

final class NativeGuestSmokeTests: NativeGuestUITestCase {
    private func normalizedQuoteFeedback(_ text: String) -> String {
        return text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "en_US_POSIX"))
            .replacingOccurrences(of: "đ", with: "d")
            .split(whereSeparator: { $0.isWhitespace }).joined(separator: " ")
    }

    private func containsQuoteSaveFeedback(_ text: String) -> Bool {
        let expected = ["Đã lưu ảnh PNG vào máy.", "Saved PNG image to your device."].map(normalizedQuoteFeedback)
        let lines = text.split(separator: "\n").map { normalizedQuoteFeedback(String($0)) }
        for start in lines.indices {
            var message = ""
            for line in lines[start...] {
                message += message.isEmpty ? line : " " + line
                if expected.contains(message) { return true }
                if !expected.contains(where: { $0.hasPrefix(message) }) { break }
            }
        }
        return false
    }

    @MainActor
    private func recognizeScreenTextObservations(_ screenshot: XCUIScreenshot) throws -> [VNRecognizedTextObservation] {
        guard let image = screenshot.image.cgImage else {
            throw NSError(domain: "NativeGuestSmokeTests.ScreenCapture", code: 1,
                          userInfo: [NSLocalizedDescriptionKey: "The screen capture has no image pixels"])
        }
        // Vision đọc pixel màn hình thật, độc lập với truy vấn AX từ xa của WebKit.
        // https://developer.apple.com/documentation/vision/recognizing-text-in-images
        let request = VNRecognizeTextRequest(completionHandler: nil)
        request.recognitionLevel = .accurate
        try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
        return request.results ?? []
    }

    @MainActor
    private func recognizeScreenText(_ screenshot: XCUIScreenshot) throws -> String {
        return try recognizeScreenTextObservations(screenshot).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
    }

    private enum NativePickerSaveAction {
        case accessibility(XCUIElement)
        case recognizedText(CGRect)
    }

    @MainActor
    private func waitForNativePickerSave(_ app: XCUIApplication, functionalTimeout: TimeInterval = 90) -> NativePickerSaveAction? {
        let started = ProcessInfo.processInfo.systemUptime
        let deadline = started + functionalTimeout
        let legacyPerformanceBudget: TimeInterval = 20
        var readinessObservedAt: TimeInterval? = nil
        var readinessOutcome = "functional_timeout"
        var waiterOutcome = "not_started"
        var nextProbeAt = started
        var probeCount = 0
        var sheetQueryCount = 0
        var stateQueryCount = 0
        var navigationQueryCount = 0
        var geometryQueryCount = 0
        var saveQueryCount = 0
        var locationQueryCount = 0
        var screenshotCount = 0
        var ocrCount = 0
        var queryTimings: [String] = []
        func recordQuery(_ query: String, startedAt: TimeInterval) {
            let endedAt = ProcessInfo.processInfo.systemUptime
            queryTimings.append("probe=\(probeCount) query=\(query) startedUptime=\(startedAt) endedUptime=\(endedAt) elapsedSeconds=\(endedAt - startedAt)")
        }
        defer {
            let ended = ProcessInfo.processInfo.systemUptime
            let elapsed = (readinessObservedAt ?? ended) - started
            let readyWithin20Seconds: Bool
            if let readyAt = readinessObservedAt {
                readyWithin20Seconds = readyAt - started <= legacyPerformanceBudget
            } else {
                readyWithin20Seconds = false
            }
            let lines = [
                "helperStartedUptime=\(started)",
                "functionalTimeoutSeconds=\(functionalTimeout)",
                "legacyPerformanceBudgetSeconds=\(legacyPerformanceBudget)",
                "firstReadyObservedElapsedSeconds=\(readinessObservedAt == nil ? -1 : elapsed)",
                "helperWallElapsedSeconds=\(ended - started)",
                "outcome=\(readinessOutcome)",
                "readyWithin20Seconds=\(readyWithin20Seconds)",
                "waiterOutcome=\(waiterOutcome)",
                "queryTimingScope=predicate_probes_only",
                "probeCount=\(probeCount)",
                "sheetQueryCount=\(sheetQueryCount)",
                "stateQueryCount=\(stateQueryCount)",
                "navigationQueryCount=\(navigationQueryCount)",
                "geometryQueryCount=\(geometryQueryCount)",
                "saveQueryCount=\(saveQueryCount)",
                "locationQueryCount=\(locationQueryCount)",
                "screenshotCount=\(screenshotCount)",
                "ocrCount=\(ocrCount)"
            ]
            let timing = XCTAttachment(string: lines.joined(separator: "\n"))
            timing.name = "quote-native-picker-readiness"
            timing.lifetime = .keepAlways
            add(timing)
            let queries = XCTAttachment(string: "helperStartedUptime=\(started)\n" + queryTimings.joined(separator: "\n"))
            queries.name = "quote-native-picker-query-timings"
            queries.lifetime = .keepAlways
            add(queries)
        }
        let sheet = app.otherElements["Browse View (Picker)"].firstMatch
        let navigation = app.navigationBars["FullDocumentManagerViewControllerNavigationBar"].firstMatch
        let save = navigation.buttons.matching(NSPredicate(format: "label IN %@", ["Lưu", "Save"] as NSArray)).firstMatch
        var recognizedText = ""
        var selectedNativeLocation = false
        var action: NativePickerSaveAction? = nil
        var visibleSaveScreenshot: XCUIScreenshot? = nil
        var visibleSaveDescription = ""
        var locationScreenshot: XCUIScreenshot? = nil
        var locationDescription = ""
        let ready = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            let probeStarted = ProcessInfo.processInfo.systemUptime
            guard probeStarted < deadline, probeStarted >= nextProbeAt else { return false }
            nextProbeAt = probeStarted + 1
            probeCount += 1
            defer { recordQuery("probe", startedAt: probeStarted) }

            // While the remote sheet is missing, issue only one sheet query per second.
            let sheetStarted = ProcessInfo.processInfo.systemUptime
            sheetQueryCount += 1
            let sheetExists = sheet.exists
            recordQuery("sheet.exists", startedAt: sheetStarted)
            guard sheetExists, ProcessInfo.processInfo.systemUptime < deadline else { return false }

            let stateStarted = ProcessInfo.processInfo.systemUptime
            stateQueryCount += 1
            let foreground = app.state == .runningForeground
            recordQuery("app.state", startedAt: stateStarted)
            guard foreground else { return false }
            let navigationStarted = ProcessInfo.processInfo.systemUptime
            navigationQueryCount += 1
            let navigationExists = navigation.exists
            recordQuery("navigation.exists", startedAt: navigationStarted)
            guard navigationExists, ProcessInfo.processInfo.systemUptime < deadline else { return false }

            let geometryStarted = ProcessInfo.processInfo.systemUptime
            let screen = app.frame
            let sheetFrame = sheet.frame
            let header = screen.intersection(sheetFrame).intersection(navigation.frame)
            geometryQueryCount += 3
            recordQuery("screen/sheet/navigation.frame", startedAt: geometryStarted)
            let saveStarted = ProcessInfo.processInfo.systemUptime
            saveQueryCount += 1
            let saveExists = save.exists
            var saveIsHittable = false
            var saveFrame = CGRect.zero
            if saveExists {
                saveQueryCount += 1
                saveIsHittable = save.isHittable
                if saveIsHittable {
                    saveQueryCount += 1
                    saveFrame = save.frame
                }
            }
            recordQuery("save.exists/isHittable/frame", startedAt: saveStarted)
            if saveExists && saveIsHittable && header.contains(saveFrame) {
                let observedAt = ProcessInfo.processInfo.systemUptime
                guard observedAt < deadline else { return false }
                readinessObservedAt = observedAt
                readinessOutcome = "accessibility"
                action = .accessibility(save)
                return true
            }

            guard ProcessInfo.processInfo.systemUptime < deadline else { return false }
            let screenshotStarted = ProcessInfo.processInfo.systemUptime
            screenshotCount += 1
            let screenshot = XCUIScreen.main.screenshot()
            recordQuery("screenshot", startedAt: screenshotStarted)
            do {
                let ocrStarted = ProcessInfo.processInfo.systemUptime
                ocrCount += 1
                let observations: [VNRecognizedTextObservation]
                do {
                    observations = try self.recognizeScreenTextObservations(screenshot)
                } catch {
                    recordQuery("vision.perform", startedAt: ocrStarted)
                    throw error
                }
                recordQuery("vision.perform", startedAt: ocrStarted)
                recognizedText = observations.compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
                let size = screenshot.image.size
                guard ProcessInfo.processInfo.systemUptime < deadline,
                      screen.width > 0, screen.height > 0, size.width > 0, size.height > 0,
                      abs(size.width / size.height - screen.width / screen.height) < 0.01 else { return false }
                let recognizedControls = observations.compactMap { observation -> (label: String, frame: CGRect)? in
                    guard let text = observation.topCandidates(1).first?.string else { return nil }
                    // Vision uses normalized image bounds with a bottom-left origin.
                    let box = observation.boundingBox
                    let frame = CGRect(x: screen.minX + box.minX * screen.width,
                                       y: screen.minY + (1 - box.maxY) * screen.height,
                                       width: box.width * screen.width, height: box.height * screen.height)
                    return frame.width > 0 && frame.height > 0 ? (self.normalizedQuoteFeedback(text), frame) : nil
                }
                let candidates = recognizedControls.filter {
                    ["luu", "save"].contains($0.label) && header.contains($0.frame)
                }.map { $0.frame }
                if candidates.count == 1, let frame = candidates.first {
                    let observedAt = ProcessInfo.processInfo.systemUptime
                    guard observedAt < deadline else { return false }
                    readinessObservedAt = observedAt
                    readinessOutcome = "recognized_text"
                    visibleSaveScreenshot = screenshot
                    visibleSaveDescription = "Visible native Save bounds: \(frame)\n" + recognizedText
                    action = .recognizedText(frame)
                    return true
                }
                let browseHeaderVisible = recognizedControls.contains {
                    ["duyet", "browse"].contains($0.label) && header.contains($0.frame)
                }
                let locations = recognizedControls.filter {
                    ["tren iphone", "on my iphone"].contains($0.label) &&
                    screen.contains($0.frame) && sheetFrame.contains($0.frame) && $0.frame.minY >= header.maxY
                }
                let location = sheet.staticTexts.matching(NSPredicate(format: "label IN %@", ["Trên iPhone", "On My iPhone"] as NSArray)).firstMatch
                if !selectedNativeLocation && browseHeaderVisible && locations.count == 1 {
                    let locationStarted = ProcessInfo.processInfo.systemUptime
                    locationQueryCount += 1
                    let locationExists = location.exists
                    if locationExists {
                        locationQueryCount += 1
                        let frame = location.frame
                        if screen.contains(frame) && sheetFrame.contains(frame) && frame.intersects(locations[0].frame) {
                            locationQueryCount += 1
                            let locationIsHittable = location.isHittable
                            recordQuery("location.exists/frame/isHittable", startedAt: locationStarted)
                            if locationIsHittable && ProcessInfo.processInfo.systemUptime < deadline {
                                selectedNativeLocation = true
                                locationScreenshot = screenshot
                                locationDescription = "Selecting native location once: \(frame)\n" + recognizedText
                                let tapStarted = ProcessInfo.processInfo.systemUptime
                                location.tap()
                                recordQuery("location.tap", startedAt: tapStarted)
                            }
                        } else {
                            recordQuery("location.exists/frame", startedAt: locationStarted)
                        }
                    } else {
                        recordQuery("location.exists", startedAt: locationStarted)
                    }
                }
            } catch {
                recognizedText = "Vision text recognition failed: \(error)"
            }
            return false
        }, object: NSObject())
        let waitResult = XCTWaiter.wait(for: [ready], timeout: max(0, deadline - ProcessInfo.processInfo.systemUptime))
        waiterOutcome = String(describing: waitResult)

        // Encode diagnostic attachments only after XCTest finishes waiting.
        if let screenshot = locationScreenshot {
            let image = XCTAttachment(screenshot: screenshot)
            image.name = "quote-native-picker-before-location-selection"
            image.lifetime = .keepAlways
            add(image)
            let text = XCTAttachment(string: locationDescription)
            text.name = "quote-native-picker-location-recognized-text"
            text.lifetime = .keepAlways
            add(text)
        }
        if let screenshot = visibleSaveScreenshot {
            let image = XCTAttachment(screenshot: screenshot)
            image.name = "quote-native-picker-visible-save-screen"
            image.lifetime = .keepAlways
            add(image)
            let text = XCTAttachment(string: visibleSaveDescription)
            text.name = "quote-native-picker-visible-save-recognized-text"
            text.lifetime = .keepAlways
            add(text)
        }
        if waitResult == .completed, let action = action { return action }
        readinessObservedAt = nil
        readinessOutcome = waitResult == .timedOut ? "functional_timeout" : "waiter_" + waiterOutcome
        let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        image.name = "quote-native-picker-save-not-found-screen"
        image.lifetime = .keepAlways
        add(image)
        let text = XCTAttachment(string: recognizedText)
        text.name = "quote-native-picker-save-not-found-recognized-text"
        text.lifetime = .keepAlways
        add(text)
        return nil
    }

    @MainActor
    private func waitForVisibleQuoteSaveFeedback() {
        // Giữ khung chụp đầu tiên và deadline15giây; không chụp rồi bỏ trước vòng OCR.
        let started = ProcessInfo.processInfo.systemUptime
        let deadline = started + 15
        var captureStarted = ProcessInfo.processInfo.systemUptime
        var captureWallStarted = Date().timeIntervalSince1970
        var screenshot = XCUIScreen.main.screenshot()
        var captureFinished = ProcessInfo.processInfo.systemUptime
        var recognizedText = ""
        var found = false
        var frames: [(screenshot: XCUIScreenshot, text: String, timing: String)] = []
        repeat {
            if !frames.isEmpty {
                captureStarted = ProcessInfo.processInfo.systemUptime
                if captureStarted >= deadline { break }
                captureWallStarted = Date().timeIntervalSince1970
                screenshot = XCUIScreen.main.screenshot()
                captureFinished = ProcessInfo.processInfo.systemUptime
            }
            let ocrStarted = ProcessInfo.processInfo.systemUptime
            do {
                recognizedText = try recognizeScreenText(screenshot)
                found = containsQuoteSaveFeedback(recognizedText)
            } catch {
                recognizedText = "Vision text recognition failed: \(error)"
            }
            let ocrFinished = ProcessInfo.processInfo.systemUptime
            let timing = "frame=\(frames.count + 1); helperStartedUptime=\(started); deadlineUptime=\(deadline); captureStartedUptime=\(captureStarted); captureFinishedUptime=\(captureFinished); captureWallStarted=\(captureWallStarted); ocrStartedUptime=\(ocrStarted); ocrFinishedUptime=\(ocrFinished); exactSuccess=\(found)"
            frames.append((screenshot: screenshot, text: recognizedText, timing: timing))
            if found || ProcessInfo.processInfo.systemUptime >= deadline { break }
            RunLoop.current.run(until: Date().addingTimeInterval(0.1))
            if ProcessInfo.processInfo.systemUptime >= deadline { break }
        } while ProcessInfo.processInfo.systemUptime < deadline
        // Chỉ mã hóa attachment sau vòng chụp/OCR để việc lưu PNG không làm lỡ toast2,8giây.
        for (index, frame) in frames.enumerated() {
            let image = XCTAttachment(screenshot: frame.screenshot)
            image.name = "quote-native-save-feedback-frame-\(index + 1)-screen"
            image.lifetime = .keepAlways
            add(image)
            let text = XCTAttachment(string: frame.timing + "\n" + frame.text)
            text.name = "quote-native-save-feedback-frame-\(index + 1)-ocr"
            text.lifetime = .keepAlways
            add(text)
        }
        let timeline = XCTAttachment(string: frames.map { $0.timing }.joined(separator: "\n"))
        timeline.name = "quote-native-save-feedback-timeline"
        timeline.lifetime = .keepAlways
        add(timeline)
        let image = XCTAttachment(screenshot: screenshot)
        image.name = "quote-native-save-feedback-screen"
        image.lifetime = .keepAlways
        add(image)
        let text = XCTAttachment(string: recognizedText)
        text.name = "quote-native-save-feedback-recognized-text"
        text.lifetime = .keepAlways
        add(text)
        XCTAssertTrue(found, "A completed native save must report its exact visible success message")
    }

    @MainActor
    private func prepareNativeFilesLocalDestination() -> Bool {
        continueAfterFailure = false
        // Bundle ID do Apple công bố; chỉ mở Duyệt và vị trí cục bộ, không xử lý màn đăng nhập/onboarding.
        let files = XCUIApplication(bundleIdentifier: "com.apple.DocumentsApp")
        files.launchArguments = ["-AppleLanguages", "(vi)", "-AppleLocale", "vi_VN"]
        let started = ProcessInfo.processInfo.systemUptime
        let deadline = started + 60
        files.launch()
        evidence("quote-files-preflight-before", app: files)
        let localLabels = ["Trên iPhone", "On My iPhone"] as NSArray
        let localIDs = ["DOC.sidebar.item.Trên iPhone", "DOC.sidebar.item.On My iPhone"] as NSArray
        let location = files.cells.matching(NSPredicate(format: "identifier IN %@ OR label IN %@", localIDs, localLabels)).firstMatch
        let localTitle = files.navigationBars.staticTexts.matching(NSPredicate(format: "label IN %@", localLabels)).firstMatch
        let browseTitle = files.navigationBars.staticTexts.matching(NSPredicate(format: "label IN %@", ["Duyệt", "Browse"] as NSArray)).firstMatch
        var selectedBrowse = false
        var selectedLocal = false
        var ready = false
        repeat {
            if files.state == .runningForeground {
                let screen = files.frame
                if localTitle.exists {
                    let frame = localTitle.frame
                    if frame.width > 0 && frame.height > 0 && screen.contains(frame) {
                        ready = true
                        break
                    }
                }
                if !selectedLocal && browseTitle.exists && location.exists {
                    let frame = location.frame
                    let header = browseTitle.frame
                    if frame.width >= 44 && frame.height >= 44 && screen.contains(frame)
                        && screen.contains(header) && frame.minY >= header.maxY && location.isHittable {
                        selectedLocal = true
                        location.tap()
                        continue
                    }
                }
                if !selectedBrowse && !selectedLocal && !browseTitle.exists {
                    let buttons = files.buttons.matching(NSPredicate(format: "label IN %@", ["Duyệt", "Browse"] as NSArray)).allElementsBoundByIndex
                    let visible = buttons.filter { button in
                        let frame = button.frame
                        return frame.width > 0 && frame.height > 0 && screen.contains(frame) && button.isHittable
                    }
                    if visible.count == 1, let button = visible.first {
                        selectedBrowse = true
                        button.tap()
                        continue
                    }
                }
            }
            RunLoop.current.run(until: Date().addingTimeInterval(0.1))
        } while ProcessInfo.processInfo.systemUptime < deadline
        evidence("quote-files-preflight-after", app: files)
        if ready { files.terminate() }
        let elapsed = ProcessInfo.processInfo.systemUptime - started
        let timing = XCTAttachment(string: "elapsedSeconds=\(elapsed)\nlocalDestinationReady=\(ready)\nselectedBrowse=\(selectedBrowse)\nselectedLocal=\(selectedLocal)")
        timing.name = "quote-files-preflight-elapsed"
        timing.lifetime = .keepAlways
        add(timing)
        let withinBudget = ready && elapsed <= 60
        XCTAssertTrue(withinBudget, "The system Files local destination must become usable within the 60-second precondition before launching Tu tập")
        guard withinBudget else { return false }
        return true
    }

    @MainActor
    func testQuoteImageUsesNativeSavePickerAndCancelKeepsDialogUsable() {
        guard prepareNativeFilesLocalDestination() else { return }
        let app = launchGuest()
        tap(app.buttons["Tạo ảnh"].firstMatch, app: app)
        let title = app.staticTexts["Tạo ảnh trích dẫn"].firstMatch
        XCTAssertTrue(title.waitForExistence(timeout: 15), "The home quote image dialog must open through its actual action")
        let saveImage = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Lưu ảnh")).firstMatch
        let loading = app.staticTexts["Đang tạo ảnh…"].firstMatch
        waitUntil("The bundled quote image must finish rendering before export", timeout: 30) {
            saveImage.exists && saveImage.isEnabled && !loading.exists
        }
        XCTAssertFalse(app.staticTexts["Không thể tải ảnh. Vui lòng thử lại."].firstMatch.exists)
        tap(saveImage, app: app)

        // iOS 26 exposes an off-sheet “Hủy” at the same screen position as the Files More button.
        let pickerNavigation = app.navigationBars["FullDocumentManagerViewControllerNavigationBar"].firstMatch
        let firstSaveAction = waitForNativePickerSave(app)
        XCTAssertNotNil(firstSaveAction, "PNG export must present the native Files destination picker instead of a blob navigation")
        guard let firstSaveAction = firstSaveAction else { return }
        XCTAssertTrue(pickerNavigation.exists, "The save action must belong to the native Files navigation")
        XCTAssertFalse(saveImage.isEnabled, "The export promise must remain pending while the native picker owns the file")
        evidence("quote-image-native-files-picker", app: app)
        let cancelLabels = NSPredicate(format: "label IN %@", ["Hủy", "Cancel"] as NSArray)
        let cancel = pickerNavigation.buttons.matching(cancelLabels).firstMatch
        if case .accessibility(_) = firstSaveAction, cancel.exists && cancel.isHittable {
            cancel.tap()
        } else {
            let sheet = app.otherElements["Browse View (Picker)"].firstMatch
            XCTAssertTrue(sheet.exists, "The Files sheet must be available for interactive dismissal")
            let handle = sheet.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.01))
            let bottom = sheet.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.94))
            handle.press(forDuration: 0.1, thenDragTo: bottom)
        }
        waitUntil("The native Files destination must dismiss when canceled") { !pickerNavigation.exists }
        waitUntil("Cancel must return to the existing quote dialog and settle its export state") {
            title.exists && saveImage.exists && saveImage.isEnabled
        }
        reveal(saveImage, app: app)
        XCTAssertTrue(insideViewport(saveImage, app: app), "Cancel must leave the quote image action reachable")
        let falseSuccess = app.staticTexts.matching(NSPredicate(format: "label IN %@", ["Đã lưu ảnh PNG vào máy.", "Đã bắt đầu tải ảnh PNG."] as NSArray)).firstMatch
        let unexpectedSuccess = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in falseSuccess.exists }, object: NSObject())
        unexpectedSuccess.isInverted = true
        XCTAssertEqual(XCTWaiter.wait(for: [unexpectedSuccess], timeout: 2), .completed, "Canceling the destination must not report a successful PNG save")
        evidence("quote-image-cancel-preserves-dialog", app: app)
        // Initialize Vision before saving so model startup cannot consume the short-lived toast.
        do {
            let canceledText = try recognizeScreenText(XCUIScreen.main.screenshot())
            XCTAssertFalse(containsQuoteSaveFeedback(canceledText), "Canceling must not display a successful native PNG save")
        } catch {
            XCTFail("Screen text recognition must be ready before the native save: \(error)")
            return
        }
        tap(saveImage, app: app)
        let secondSaveAction = waitForNativePickerSave(app)
        XCTAssertNotNil(secondSaveAction, "A second export must open a fresh native destination after cancellation")
        guard let secondSaveAction = secondSaveAction else { return }
        XCTAssertFalse(saveImage.isEnabled, "The second export must keep its source file until native completion")
        switch secondSaveAction {
        case .accessibility(let pickerSave):
            XCTAssertTrue(pickerSave.isHittable)
            pickerSave.tap()
        case .recognizedText(let frame):
            let viewport = app.frame
            let sheet = app.otherElements["Browse View (Picker)"].firstMatch
            guard app.state == .runningForeground && sheet.exists && pickerNavigation.exists && viewport.contains(frame) &&
                  sheet.frame.contains(frame) && pickerNavigation.frame.contains(frame) else {
                XCTFail("The recognized Save control must remain inside the foreground native picker header")
                return
            }
            app.coordinate(withNormalizedOffset: CGVector(dx: (frame.midX - viewport.minX) / viewport.width,
                dy: (frame.midY - viewport.minY) / viewport.height)).tap()
        }
        waitForVisibleQuoteSaveFeedback()
        waitUntil("Saving the native PNG must return to the usable quote dialog") {
            !pickerNavigation.exists && title.exists && saveImage.exists && saveImage.isEnabled
        }
        evidence("quote-image-native-save-completed", app: app)
        tap(app.buttons["Đóng"].firstMatch, app: app)
        waitUntil("The quote dialog must still close after canceling native export") { !title.exists }
        navigate("Cá nhân", app: app)
    }

    @MainActor
    func testRosaryBackPreservesCountInPortraitAndLandscape() {
        let app = launchGuest()
        navigate("Tu tập", app: app)
        openRosaryFromCatalog(app)
        for pass in 1...5 {
            for orientation in [UIDeviceOrientation.portrait, .landscapeLeft] {
                rotate(orientation, app: app)
                let count = rosaryCount(app)
                tap(app.buttons["Niệm một hạt"].firstMatch, app: app)
                XCTAssertTrue(app.staticTexts[String(count + 1)].firstMatch.waitForExistence(timeout: 10))
                XCTAssertEqual(rosaryCount(app), count + 1, "One real tap must increase the rosary count exactly once")
                let back = app.buttons["Quay lại tu tập"].firstMatch
                reveal(back, app: app)
                XCTAssertGreaterThanOrEqual(back.frame.width, 44)
                XCTAssertGreaterThanOrEqual(back.frame.height, 44)
                evidence("rosary-pass-\(pass)-\(orientation == .portrait ? "portrait" : "landscape")", app: app)
                back.tap()
                waitUntil("Rosary back must close the tool") { !back.exists }
                openRosaryFromCatalog(app)
                XCTAssertEqual(rosaryCount(app), count + 1, "Real Back and catalog reopening must preserve the count")
            }
        }
    }

    @MainActor
    func testMotionSettingPersistsAcrossNativeDeepLinks() {
        let app = launchGuest()
        let homeLogin = app.buttons["Đăng nhập ngay"].firstMatch
        guard homeLoginReady(homeLogin, app: app) else { return }
        homeLogin.tap()
        XCTAssertFalse(app.buttons["Đăng nhập bằng Facebook"].exists)
        for label in ["Đăng nhập bằng Google", "Đăng nhập bằng Apple"] {
            let provider = app.buttons[label].firstMatch
            reveal(provider, app: app)
            XCTAssertTrue(insideViewport(provider, app: app), "Banner must open the real account page with a reachable provider: \(label)")
            XCTAssertTrue(provider.isEnabled)
        }
        evidence("home-login-banner-opens-native-account-providers", app: app)
        tap(app.buttons["Quay lại"].firstMatch, app: app)
        waitUntil("Account Back must leave the provider subpage before opening settings") {
            !app.buttons["Đăng nhập bằng Google"].firstMatch.exists
        }
        openSettings(app)
        openAppearance(app)
        XCTAssertEqual(checked(app.switches["Hiệu ứng chuyển động"].firstMatch), true, "Fresh install enables motion")
        setMotion(false, app: app)
        evidence("motion-off", app: app)
        // Một deep link ấm và một deep link lạnh kiểm chứng chính contract native, không dùng cho mọi bước điều hướng.
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap?action=rosary")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        let startDialog = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Bắt Đầu Lần Hạt?")).firstMatch
        XCTAssertTrue(startDialog.waitForExistence(timeout: 20), "Warm rosary deep link must expose its actual confirmation dialog")
        let start = startDialog.buttons["Bắt đầu 🙏"].firstMatch
        XCTAssertTrue(start.waitForExistence(timeout: 15), "Rosary confirmation must expose its actual Start action")
        // Modal ẩn footer khỏi AX; không gọi reveal toàn trang trong lúc deep link đang mở modal.
        let viewport = app.frame
        let modalFrame = startDialog.frame
        let startFrame = start.frame
        guard startFrame.width >= 44 && startFrame.height >= 44 && viewport.contains(startFrame) &&
            modalFrame.contains(startFrame) && start.isHittable else {
            evidence("warm-rosary-start-invalid-geometry", app: app)
            XCTFail("Warm rosary Start must be visible and hittable inside the actual modal")
            return
        }
        app.coordinate(withNormalizedOffset: CGVector(dx: (startFrame.midX - viewport.minX) / viewport.width,
            dy: (startFrame.midY - viewport.minY) / viewport.height)).press(forDuration: 0.08)
        waitUntil("Warm rosary Start must close its confirmation dialog") { !startDialog.exists }
        evidence("rosary-motion-off", app: app)
        tap(app.buttons["Quay lại tu tập"].firstMatch, app: app)
        openSettings(app)
        openAppearance(app)
        XCTAssertEqual(checked(app.switches["Hiệu ứng chuyển động"].firstMatch), false)
        app.terminate()
        openNativeLink(URL(string: "vn.quangtu.tutam:///ca-nhan?tab=settings")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        XCTAssertTrue(app.switches["Bật thông báo nhắc nhở tu tập"].firstMatch.waitForExistence(timeout: 30))
        openAppearance(app)
        XCTAssertEqual(checked(app.switches["Hiệu ứng chuyển động"].firstMatch), false, "Motion setting must survive native cold deep link")
        setMotion(true, app: app)
        evidence("motion-restored", app: app)
    }

    @MainActor
    func testExistingNotificationButtonDeliversToSystemNotificationCenter() {
        let app = launchGuest()
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        openSettings(app)
        XCTAssertEqual(checked(app.switches["Bật thông báo nhắc nhở tu tập"].firstMatch), true)
        let sound = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Âm thanh & rung thông báo Âm thanh:")).firstMatch
        // Bấm summary thật sau khi đã cuộn nó vào viewport; không dựa vào exists của children mounted ẩn.
        reveal(sound, app: app)
        evidence("notification-sound-before", app: app)
        tap(sound, app: app)
        evidence("notification-sound-after", app: app)
        let send = app.buttons["🔔 Gửi thử thông báo mẫu"].firstMatch
        tap(send, app: app)
        allowExpectedNotificationPermission(app)
        // Nút trở lại tên thường sau promise schedule. Toast chỉ tồn tại 2.8s; bằng chứng cuối vẫn phải là iOS nhận thông báo.
        XCTAssertTrue(send.waitForExistence(timeout: 20), "Native test scheduling must finish before backgrounding")
        evidence("notification-scheduled", app: app)
        XCUIDevice.shared.press(.home)
        XCTAssertTrue(springboard.wait(for: .runningForeground, timeout: 10))
        let top = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.12, dy: 0.01))
        let bottom = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.12, dy: 0.80))
        top.press(forDuration: 0.1, thenDragTo: bottom)
        let title = "🔔 Kiểm tra thông báo Tu Tập Phật Pháp"
        let body = "Nhắc nhở tu tập hoạt động tốt!"
        let deliveredTitle = springboard.staticTexts[title].firstMatch
        let deliveredBody = springboard.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", body)).firstMatch
        let grouped = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", title, body)).firstMatch
        waitUntil("OS Notification Center must expose the exact test notification title and body", timeout: 25) {
            (deliveredTitle.exists && deliveredBody.exists) || grouped.exists
        }
        evidence("notification-system-received", app: springboard)
    }
}

final class NativeNotificationTypingTests: NativeGuestUITestCase {
    @MainActor
    func testNotificationPromptWaitsUntilUserFinishesTypingAfterResume() {
        let app = launchGuest()
        navigate("Kinh sách", app: app)
        let search = librarySearch(app)
        // Chạm giữa ô nhập; điểm AX mặc định có thể nằm sát mép và bị hủy.
        search.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        let keyboard = app.keyboards.firstMatch
        let keyboardReady = keyboard.waitForExistence(timeout: 10)
        if !keyboardReady { evidence("notification-typing-initial-focus-not-ready", app: app) }
        XCTAssertTrue(keyboardReady, "The initial user tap must focus the search field and open its real keyboard")
        search.typeText("kinh")
        waitUntil("The initial native search must expose the complete typed text") { search.value as? String == "kinh" }

        XCUIDevice.shared.press(.home)
        app.activate()
        let prompt = startupNotificationPrompt(app)
        XCTAssertFalse(prompt.waitForExistence(timeout: 3), "An automatic reminder must leave ongoing typing uninterrupted")
        search.typeText(" sach")
        waitUntil("Resumed typing must preserve and complete the same search query") { search.value as? String == "kinh sach" }
        XCTAssertEqual(search.value as? String, "kinh sach")
        evidence("notification-resume-with-real-keyboard", app: app)

        let filter = app.buttons["Lọc"].firstMatch
        XCTAssertTrue(filter.waitForExistence(timeout: 10) && filter.isHittable)
        filter.press(forDuration: 0.15)
        if keyboard.exists && !prompt.exists {
            let done = app.toolbars.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray)).firstMatch
            XCTAssertTrue(done.waitForExistence(timeout: 5) && done.isHittable)
            done.tap()
        }
        XCTAssertTrue(prompt.waitForExistence(timeout: 15), "After editing ends the pending notification dialog must appear")
        deferStartupNotificationPrompt(app)
        let categories = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Lọc theo danh mục")).firstMatch
        XCTAssertTrue(categories.waitForExistence(timeout: 10), "The held Filter tap must open the category control")
        XCTAssertEqual(search.value as? String, "kinh sach")
    }
}

final class NativeExtendedGuestTests: NativeGuestUITestCase {
    @MainActor
    private func reflectionGuidePercent(_ app: XCUIApplication) -> Int {
        let controls = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Chỉnh cỡ chữ hướng dẫn")).firstMatch
        let percent = controls.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "^[0-9]{2,3}%$")).firstMatch
        XCTAssertTrue(percent.waitForExistence(timeout: 10), "The actual guide font control must expose its percentage")
        guard let value = Int(percent.label.dropLast()) else {
            XCTFail("Guide font percentage must be numeric")
            return 0
        }
        return value
    }

    @MainActor
    private func reflectionGuideParagraphFrame(_ app: XCUIApplication) -> CGRect {
        let paragraph = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Sám là ăn năn lỗi trước, Hối là chừa bỏ lỗi sau")).firstMatch
        reveal(paragraph, app: app)
        var previous: CGRect?
        waitUntil("The same rendered guide paragraph must have stable, visible native text geometry") {
            guard paragraph.exists, app.frame.contains(paragraph.frame), paragraph.frame.height > 0 else { return false }
            let frame = paragraph.frame
            if previous == frame { return true }
            previous = frame
            return false
        }
        return paragraph.frame
    }

    @MainActor
    func testReflectionGuideFontButtonsResizeNativeTextAndPersistWithinLimits() {
        let app = launchGuest()
        navigate("Tu tập", app: app)
        tap(app.buttons["Quán chiếu việc thiện ác trong ngày"].firstMatch, app: app)
        let heading = app.staticTexts["Hướng Dẫn Quán Chiếu Thiện Ác & Sám Hối"].firstMatch
        if !heading.exists {
            tap(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Xem hướng dẫn quán chiếu")).firstMatch, app: app)
        }
        XCTAssertTrue(heading.waitForExistence(timeout: 15))
        let smaller = app.buttons["Giảm cỡ chữ"].firstMatch
        let larger = app.buttons["Tăng cỡ chữ"].firstMatch
        let viewportWidth = app.frame.width
        for _ in 0..<6 {
            reveal(smaller, app: app)
            if !smaller.isEnabled { break }
            let before = reflectionGuidePercent(app)
            smaller.tap()
            waitUntil("A− must lower the displayed guide percentage after one tap") { self.reflectionGuidePercent(app) < before }
        }
        XCTAssertEqual(reflectionGuidePercent(app), 85)
        XCTAssertFalse(smaller.isEnabled, "A− must stop at the saved 85% lower limit")
        let small = reflectionGuideParagraphFrame(app)
        evidence("reflection-guide-native-text-85-percent", app: app)
        for _ in 0..<6 {
            reveal(larger, app: app)
            if !larger.isEnabled { break }
            let before = reflectionGuidePercent(app)
            larger.tap()
            waitUntil("A+ must raise the displayed guide percentage after one tap") { self.reflectionGuidePercent(app) > before }
        }
        XCTAssertEqual(reflectionGuidePercent(app), 135)
        XCTAssertFalse(larger.isEnabled, "A+ must stop at the saved 135% upper limit")
        let large = reflectionGuideParagraphFrame(app)
        XCTAssertEqual(app.frame.width, viewportWidth, accuracy: 1, "Font comparisons must use the same viewport")
        XCTAssertGreaterThan(large.height, small.height + 1, "Guide text must actually grow; changing only the percentage is insufficient")
        evidence("reflection-guide-native-text-135-percent", app: app)
        tap(smaller, app: app)
        waitUntil("A− must reduce the large guide text to 125%") { self.reflectionGuidePercent(app) == 125 }
        let reduced = reflectionGuideParagraphFrame(app)
        XCTAssertLessThan(reduced.height, large.height, "A− must reduce rendered text geometry as well as its label")
        // Hide/show is a view-only action. Do not start writing or save a journal entry.
        tap(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Ẩn hướng dẫn")).firstMatch, app: app)
        waitUntil("Hiding the guide must remove its font controls") { !larger.exists }
        tap(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Xem hướng dẫn quán chiếu")).firstMatch, app: app)
        reveal(larger, app: app)
        XCTAssertEqual(reflectionGuidePercent(app), 125, "Reopened guide must retain its actual font preference")
        let reopened = reflectionGuideParagraphFrame(app)
        XCTAssertEqual(reopened.height, reduced.height, accuracy: 2, "Reopened text must retain the same rendered size")
        let geometry = XCTAttachment(string: "85%: \(small); 135%: \(large); 125%: \(reduced); reopened125%: \(reopened); viewportWidth: \(viewportWidth)")
        geometry.name = "reflection-guide-native-font-geometry"
        geometry.lifetime = .keepAlways
        add(geometry)
        evidence("reflection-guide-native-font-persisted-after-reopen", app: app)
    }

    @MainActor
    func testNativeScriptureCopyingReferenceAndGhost() {
        let app = launchGuest()
        evidence("copy-before-native-url-open", app: app)
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 45), "Native WKWebView must load after opening scripture copying URL")
        deferStartupNotificationPrompt(app, timeout: 7)
        evidence("copy-after-native-url-open", app: app)
        let bookChoiceSwitch = app.switches.matching(NSPredicate(format: "label == %@", "01 KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN 13 phẩm")).firstMatch
        let bookChoiceButton = app.buttons.matching(NSPredicate(format: "label == %@", "01 KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN 13 phẩm")).firstMatch
        waitUntil("The actual book selector must finish loading before selection", timeout: 45) {
            (bookChoiceSwitch.exists && bookChoiceSwitch.isEnabled) || (bookChoiceButton.exists && bookChoiceButton.isEnabled)
        }
        let bookChoice = bookChoiceSwitch.exists ? bookChoiceSwitch : bookChoiceButton
        tap(bookChoice, app: app)
        let begin = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Tôi đã đọc, tiếp tục chép")).firstMatch
        waitUntil("The selected book must expose its ready instruction action", timeout: 30) { begin.exists && begin.isEnabled }
        tap(begin, app: app)

        let ghost = app.switches["Chữ mờ"].firstMatch
        XCTAssertTrue(ghost.waitForExistence(timeout: 20))
        XCTAssertEqual(ghost.value as? String, "0")
        guard let displaySelection = captureCopyingDisplayBeforeGhost(app, phase: "copy-reference-before-ghost") else { return }
        assertCopyingReferencePanel(app, visible: true)

        let editor = app.textViews["Tự gõ bản chép của bạn"].firstMatch
        let reference = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Nội dung kinh mẫu")).firstMatch
        let header = app.buttons["Đổi kinh hoặc phẩm"].firstMatch
        // WebKit groups this heading into one StaticText; require its actual whole frame, not an invented word rectangle.
        let laterReferenceHeading = "TỊNH PHÁP GIỚI CHÂN NGÔN"
        let headerTopBeforeKeyboard = header.frame.minY
        tap(editor, app: app)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        let keyboardToolbar = app.toolbars.firstMatch
        waitUntil("Keyboard panning must keep the header anchored and the writing/reference controls above its toolbar", timeout: 20) {
            // One native snapshot keeps the geometry checks within the same layout and waiter budget.
            guard let snapshot = try? app.snapshot() else { return false }
            var pending = snapshot.children
            var headers: [XCUIElementSnapshot] = []
            var references: [XCUIElementSnapshot] = []
            var editors: [XCUIElementSnapshot] = []
            var toolbars: [XCUIElementSnapshot] = []
            while let node = pending.popLast() {
                if node.elementType == .button && node.label == "Đổi kinh hoặc phẩm" { headers.append(node) }
                if node.elementType == .other && node.label.hasPrefix("Nội dung kinh mẫu") { references.append(node) }
                if node.elementType == .textView && node.label == "Tự gõ bản chép của bạn" { editors.append(node) }
                if node.elementType == .toolbar { toolbars.append(node) }
                pending.append(contentsOf: node.children)
            }
            guard headers.count == 1, references.count == 1, editors.count == 1, toolbars.count == 1 else { return false }
            let headerFrame = headers[0].frame, editorFrame = editors[0].frame
            return headers[0].isEnabled && headerFrame.width > 0 && headerFrame.height > 0
                && snapshot.frame.contains(headerFrame) && headerFrame.minY <= headerTopBeforeKeyboard + 2
                && references[0].frame.maxY <= toolbars[0].frame.minY + 1
                && editors[0].isEnabled && editorFrame.width > 0 && editorFrame.height > 0
                && snapshot.frame.intersects(editorFrame)
        }
        XCTAssertTrue(header.isHittable && editor.isHittable,
                      "The actual header and editor must remain hittable above the native keyboard")
        XCTAssertTrue(reference.exists)
        XCTAssertEqual(referenceContainsUniqueText(reference, label: laterReferenceHeading), false, "The later heading must start outside the reference viewport")
        evidence("copy-ghost-keyboard-before-typing", app: app)

        editor.typeText("TI")
        editor.typeText(XCUIKeyboardKey.delete.rawValue)
        editor.typeText("INH KHAU NGHIEP CHON NGON\n")
        editor.typeText("Tu ri tu ri, ma ha tu ri tu tu ri, ta ba ha. TINH TAM NGHIEP CHAN NGON An ta pha ba pha, truat da ta pha, dat ma ta pha, ba pha truat do ham. TINH PHAP GIOI")
        let typed = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        typed.name = "copy-ghost-keyboard-immediately-after-typing"
        typed.lifetime = .keepAlways
        add(typed)
        waitUntil("The reference must scroll the whole later heading into view while typing", timeout: 20) {
            self.referenceContainsUniqueText(reference, label: laterReferenceHeading) == true
        }
        XCTAssertTrue(app.keyboards.firstMatch.exists)
        XCTAssertEqual(ghost.value as? String, "0", "Theo chữ trong kinh mẫu được kiểm tra khi Chữ mờ tắt")
        XCTAssertTrue(insideViewport(header, app: app))
        let statusBar = app.statusBars.firstMatch
        if statusBar.exists && !statusBar.frame.isEmpty {
            XCTAssertGreaterThanOrEqual(header.frame.minY, statusBar.frame.maxY - 1)
        }
        let followed = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        followed.name = "copy-ghost-keyboard-reference-followed"
        followed.lifetime = .keepAlways
        add(followed)
        let editorHeightWithReference = editor.frame.height
        tap(ghost, app: app)
        XCTAssertEqual(ghost.value as? String, "1")
        assertCopyingReferencePanel(app, visible: false)
        XCTAssertTrue(app.keyboards.firstMatch.exists, "Bật Chữ mờ phải giữ bàn phím đang gõ")
        waitUntil("Ẩn toàn bộ kinh mẫu phải dành thêm chiều cao thực cho editor") {
            editor.frame.height > editorHeightWithReference + 1 && editor.isHittable
        }
        evidence("copy-ghost-keyboard-reference-hidden", app: app)
        tap(ghost, app: app)
        XCTAssertEqual(ghost.value as? String, "0")
        assertCopyingReferencePanel(app, visible: true)
        XCTAssertTrue(app.keyboards.firstMatch.exists, "Tắt Chữ mờ phải giữ bàn phím đang gõ")
        waitUntil("Kinh mẫu phải khôi phục đúng tiêu đề đang chép mà không cần gõ phím tiếp", timeout: 20) {
            self.referenceContainsUniqueText(reference, label: laterReferenceHeading) == true
                && reference.frame.maxY <= keyboardToolbar.frame.minY + 1
        }
        // Đóng bàn phím bằng accessory thật trước khi đọc AX value của contenteditable trên iOS.
        let done = app.toolbars.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray)).firstMatch
        XCTAssertTrue(done.waitForExistence(timeout: 5) && done.isHittable)
        done.tap()
        waitUntil("The native Done action must dismiss the keyboard") { !app.keyboards.firstMatch.exists }
        // Đã trở lại chế độ thường bằng công tắc thật; đọc lại bản chép sau khi đóng bàn phím.
        XCTAssertEqual(ghost.value as? String, "0")
        let plainEditor = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        plainEditor.name = "copy-typed-text-after-disabling-ghost"
        plainEditor.lifetime = .keepAlways
        add(plainEditor)
        // Mobile mặc định cuộn liên tục; không chạm nút mode đã ẩn theo UI mới.
        guard assertNativeCopyingContinuousDefault(app, phase: "copy-ghost") else { return }
        XCTAssertEqual(copyingEditorDisplaySelection(app), displaySelection,
                       "Bật/tắt Chữ mờ phải giữ lựa chọn font và cỡ chữ")
        waitUntil("The editor must retain the corrected Vietnamese heading and follow the reference across lines", timeout: 20) {
            // Default continuous cho phép đọc đúng editor bằng một snapshot scope hẹp.
            guard let snapshot = try? editor.snapshot(), snapshot.elementType == .textView,
                  snapshot.label == "Tự gõ bản chép của bạn", let text = snapshot.value as? String else { return false }
            let words = text.split(whereSeparator: { $0.isWhitespace }).joined(separator: " ")
            return words.contains("TỊNH KHẨU NGHIỆP CHƠN NGÔN")
                && words.contains("GIỚI")
                && !words.contains("(3 lần)")
        }
        evidence("copy-ghost-text-retained-after-keyboard", app: app)
        tap(editor, app: app)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        let review = app.buttons["Rà soát đoạn này"].firstMatch
        XCTAssertTrue(review.exists && review.isHittable)
        tap(review, app: app)
        let reviewDialog = app.otherElements.matching(NSPredicate(
            format: "label BEGINSWITH %@ AND (label ENDSWITH %@ OR label ENDSWITH %@)",
            "Rà soát đoạn này", "hộp thoại web", "web dialog"
        )).firstMatch
        XCTAssertTrue(reviewDialog.waitForExistence(timeout: 10), "Rà soát phải mở ngay từ lần chạm đầu khi bàn phím đang hiện")
        XCTAssertTrue(reviewDialog.buttons["Đóng rà soát"].firstMatch.isHittable)
        evidence("copy-review-opens-from-active-keyboard", app: app)
    }

    @MainActor
    private func referenceContainsUniqueText(_ reference: XCUIElement, label: String) -> Bool? {
        guard let snapshot = try? reference.snapshot() else { return nil }
        var pending = snapshot.children
        var textFrame: CGRect?
        while let node = pending.popLast() {
            if node.elementType == .staticText && node.label == label {
                guard textFrame == nil else { return nil }
                textFrame = node.frame
            }
            pending.append(contentsOf: node.children)
        }
        guard let textFrame = textFrame else { return nil }
        // Đo vùng tham chiếu và toàn bộ StaticText duy nhất trong cùng snapshot AX.
        return snapshot.frame.contains(textFrame)
    }

    @MainActor
    private func selectPracticePaper(_ label: String, app: XCUIApplication) {
        let toolbar = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "Tùy chỉnh chế độ tu tập")).firstMatch
        XCTAssertTrue(toolbar.waitForExistence(timeout: 15), "Practice must expose its actual customization toolbar")
        let display = toolbar.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Tùy chỉnh")).firstMatch
        if display.exists {
            // On phones the swatches live in the display sheet. The trigger may extend past the toolbar's right edge.
            let viewport = app.frame
            let target = display.frame.intersection(toolbar.frame).intersection(viewport)
            guard target.width >= 44 && target.height >= 44 && display.isHittable else {
                XCTFail("The practice display settings trigger must be reachable in the toolbar")
                return
            }
            app.coordinate(withNormalizedOffset: CGVector(dx: (target.midX - viewport.minX) / viewport.width,
                dy: (target.midY - viewport.minY) / viewport.height)).tap()
            let sheet = app.otherElements.matching(NSPredicate(
                format: "label BEGINSWITH %@ AND (label ENDSWITH %@ OR label ENDSWITH %@)",
                "Tùy chỉnh hiển thị & hành trì", "hộp thoại web", "web dialog"
            )).firstMatch
            XCTAssertTrue(sheet.waitForExistence(timeout: 10), "The practice display settings sheet must open")
            let toggle = sheet.switches[label].firstMatch
            let paper = toggle.exists ? toggle : sheet.buttons[label].firstMatch
            tap(paper, app: app)
            waitUntil("The named practice paper must be selected in the settings sheet") { self.checked(paper) == true }
            tap(sheet.buttons["Đóng bảng chọn"].firstMatch, app: app)
            waitUntil("Closing display settings must return to the active practice") { !sheet.exists && toolbar.exists }
            return
        }
        let initialPaper = labelledToggle(label, app: app)
        // WebKit may clamp offscreen-left AX frames to the toolbar's left edge.
        // Use that geometry only to prioritize a direction, then search both ways.
        let preferRight = initialPaper.exists && initialPaper.frame.minX <= toolbar.frame.minX
        for swipeRight in [preferRight, !preferRight] {
            for step in 0...8 {
                let paper = labelledToggle(label, app: app)
                let frame = paper.exists ? paper.frame : .zero
                if paper.exists && app.frame.contains(frame) && toolbar.frame.contains(frame) && paper.isHittable {
                    paper.tap()
                    XCTAssertEqual(checked(paper), true, "The named paper must become selected after one real tap")
                    return
                }
                if step < 8 {
                    let barFrame = toolbar.frame
                    let viewport = app.frame
                    // Stay in the verified bottom padding, clear of the native speed select.
                    let startPoint = CGPoint(x: barFrame.midX + (swipeRight ? -0.125 : 0.125) * barFrame.width, y: barFrame.maxY - 4)
                    let endPoint = CGPoint(x: barFrame.midX + (swipeRight ? 0.125 : -0.125) * barFrame.width, y: barFrame.maxY - 4)
                    guard barFrame.width > 0, barFrame.height > 8,
                          viewport.contains(barFrame),
                          barFrame.contains(startPoint), barFrame.contains(endPoint),
                          viewport.contains(startPoint), viewport.contains(endPoint) else {
                        evidence("invalid-practice-toolbar-geometry-" + label, app: app)
                        XCTFail("Practice toolbar must expose a safe contained drag path")
                        return
                    }
                    let start = toolbar.coordinate(withNormalizedOffset: CGVector(dx: (startPoint.x - barFrame.minX) / barFrame.width, dy: (startPoint.y - barFrame.minY) / barFrame.height))
                    let end = toolbar.coordinate(withNormalizedOffset: CGVector(dx: (endPoint.x - barFrame.minX) / barFrame.width, dy: (endPoint.y - barFrame.minY) / barFrame.height))
                    start.press(forDuration: 0.1, thenDragTo: end, withVelocity: .slow, thenHoldForDuration: 0.1)
                }
            }
        }
        evidence("unreachable-practice-paper-" + label, app: app)
        XCTFail("The actual horizontal toolbar must reveal the requested paper: \(label)")
    }

    @MainActor
    func testOfflineLibrarySearchChapterReadingAndLargeTextRotation() {
        let app = launchGuest()
        navigate("Kinh sách", app: app)
        let search = librarySearch(app)
        search.tap()
        search.typeText("Kinh Địa Tạng Bồ Tát Bổn Nguyện Giảng Giải")
        let book = app.buttons["Đọc ngay Kinh Địa Tạng Bồ Tát Bổn Nguyện Giảng Giải"].firstMatch
        tap(book, app: app)
        let chapter = app.buttons.matching(NSPredicate(format: "label CONTAINS[cd] %@", "Duyên Khởi Của Pháp Hội Giảng Kinh")).firstMatch
        tap(chapter, app: app)
        let body = app.staticTexts.matching(NSPredicate(format: "label CONTAINS[cd] %@", "Tất cả mọi nơi đều là đạo tràng")).firstMatch
        XCTAssertTrue(body.waitForExistence(timeout: 30), "Bundled chapter body must render while production hosts are blocked")
        let larger = app.buttons["Chữ lớn hơn"].firstMatch
        reveal(larger, app: app)
        XCTAssertGreaterThanOrEqual(larger.frame.width, 44)
        XCTAssertGreaterThanOrEqual(larger.frame.height, 44)
        for _ in 0..<3 { larger.tap() }
        XCTAssertTrue(app.staticTexts["18px"].firstMatch.waitForExistence(timeout: 10), "Reader font control must reflect three real increments")
        var purplePaper = labelledToggle("Nền giấy Tím nhạt", app: app)
        if !purplePaper.exists || !insideViewport(purplePaper, viewport: app.frame) || !purplePaper.isHittable {
            tap(app.buttons["Công cụ"].firstMatch, app: app)
        }
        for _ in 0..<8 {
            purplePaper = labelledToggle("Nền giấy Tím nhạt", app: app)
            if purplePaper.exists && insideViewport(purplePaper, viewport: app.frame) && purplePaper.isHittable { break }
            let next = app.buttons["Cuộn thanh công cụ sang phải"].firstMatch
            guard next.exists && next.isEnabled else { break }
            tap(next, app: app)
        }
        purplePaper = labelledToggle("Nền giấy Tím nhạt", app: app)
        tap(purplePaper, app: app)
        XCTAssertEqual(checked(purplePaper), true, "The real reader must select its purple paper")
        evidence("offline-reader-purple-header-and-system-bars", app: app)
        for _ in 0..<8 {
            let automatic = labelledToggle("Nền giấy Tự động", app: app)
            if automatic.exists && insideViewport(automatic, viewport: app.frame) && automatic.isHittable { break }
            let previous = app.buttons["Cuộn thanh công cụ sang trái"].firstMatch
            guard previous.exists && previous.isEnabled else { break }
            tap(previous, app: app)
        }
        let automaticPaper = labelledToggle("Nền giấy Tự động", app: app)
        tap(automaticPaper, app: app)
        XCTAssertEqual(checked(automaticPaper), true, "Reader Auto must be selectable through the actual toolbar")
        evidence("offline-reader-auto-paper", app: app)
        let closeTools = app.buttons["Đóng công cụ"].firstMatch
        if closeTools.exists && closeTools.isHittable { closeTools.tap() }
        evidence("offline-reader-large-text-portrait", app: app)
        rotate(.landscapeLeft, app: app)
        let backToContents = app.buttons["Mục lục"].firstMatch
        reveal(backToContents, app: app)
        XCTAssertGreaterThanOrEqual(backToContents.frame.width, 44)
        XCTAssertGreaterThanOrEqual(backToContents.frame.height, 44)
        evidence("offline-reader-large-text-landscape", app: app)
        backToContents.tap()
        XCTAssertTrue(chapter.waitForExistence(timeout: 15), "Back from chapter must return to real table of contents")
        tap(app.buttons["Quay lại"].firstMatch, app: app)
        XCTAssertTrue(librarySearch(app).isHittable, "Closing table of contents must return to the searchable library")
        rotate(.portrait, app: app)
        openSettings(app)
        openAppearance(app)
        tap(labelledToggle("Tối", app: app), app: app)
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap?article=tt_1780910773084&chap=3")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        let practice = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Vào chế độ tu tập")).firstMatch
        tap(practice, app: app)
        tap(app.buttons["Bắt đầu 🙏"].firstMatch, app: app)
        XCTAssertTrue(app.staticTexts["PHẨM 3: QUÁN CHÚNG SINH NGHIỆP DUYÊN"].firstMatch.waitForExistence(timeout: 20))
        selectPracticePaper("Tím nhạt", app: app)
        evidence("practice-purple-shared-theme-header-toolbar-footer", app: app)
        selectPracticePaper("Trắng", app: app)
        evidence("practice-white-shared-theme-header-toolbar-footer", app: app)
        selectPracticePaper("Tự động", app: app)
        evidence("practice-auto-shared-theme", app: app)
        let controls = app.otherElements.matching(NSPredicate(format: "label == %@", "Bảng điều khiển tu tập")).firstMatch
        let collapseControls = controls.buttons["Thu gọn công cụ tu tập"].firstMatch
        let increment = controls.buttons["+1"].firstMatch
        let decrement = controls.buttons["-1"].firstMatch
        let openControls = controls.buttons["Mở công cụ tu tập"].firstMatch
        func tapFloatingControl(_ button: XCUIElement, collapsed: Bool = false) {
            var previousFrame: CGRect?
            waitUntil("The chosen floating control must settle in its visible panel before tapping") {
                guard controls.exists && button.exists && button.isHittable else { return false }
                let frame = button.frame
                let panel = controls.frame
                guard frame.width >= 44 && frame.height >= 44 && app.frame.contains(frame)
                        && panel.insetBy(dx: -1, dy: -1).contains(frame) else { return false }
                if collapsed && controls.buttons.count != 1 { return false }
                let settled = previousFrame == frame
                previousFrame = frame
                return settled
            }
            let target = button.frame
            let viewport = app.frame
            app.coordinate(withNormalizedOffset: CGVector(dx: (target.midX - viewport.minX) / viewport.width,
                dy: (target.midY - viewport.minY) / viewport.height)).tap()
        }
        tapFloatingControl(collapseControls)
        waitUntil("Collapsed practice controls must disappear from accessibility") {
            !increment.exists && !decrement.exists && openControls.exists
        }
        XCTAssertTrue(insideViewport(openControls, app: app) && openControls.isHittable, "Collapsed practice controls must retain a reachable opener")
        // The accessibility group may extend above the actual 46 pt opener in WebKit.
        let aboveOpener = openControls.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0))
            .withOffset(CGVector(dx: 0, dy: -12))
        aboveOpener.tap()
        XCTAssertTrue(openControls.exists && !increment.exists, "A tap on the reading surface above the opener must leave the panel collapsed")
        evidence("practice-controls-collapsed-before-reopen", app: app)
        tapFloatingControl(openControls, collapsed: true)
        XCTAssertTrue(increment.waitForExistence(timeout: 15))
        XCTAssertTrue(controls.staticTexts["0"].firstMatch.exists, "Fresh practice counter must start at zero")
        tapFloatingControl(increment)
        waitUntil("One increment must increase the real practice counter to exactly one") { controls.staticTexts["1"].firstMatch.exists }
        tapFloatingControl(decrement)
        waitUntil("One decrement must restore the real practice counter to zero") { controls.staticTexts["0"].firstMatch.exists }
        tapFloatingControl(collapseControls)
        waitUntil("Reclosed practice controls must remain absent from accessibility") {
            !increment.exists && !decrement.exists && openControls.exists
        }
        XCTAssertTrue(insideViewport(openControls, app: app) && openControls.isHittable, "Reclosed practice controls must keep their opener reachable")
        evidence("practice-controls-collapsed-accessibility", app: app)
    }

    @MainActor
    func testNativeCatalogExcludesWebOnlyBookAndSearchCanBeCleared() {
        let app = launchGuest()
        navigate("Kinh sách", app: app)
        let search = librarySearch(app)
        search.tap()
        search.typeText("Kinh Địa Tạng Bồ Tát Bổn Nguyện Giảng Giải")
        let book = app.buttons["Đọc ngay Kinh Địa Tạng Bồ Tát Bổn Nguyện Giảng Giải"].firstMatch
        XCTAssertTrue(book.waitForExistence(timeout: 25))
        let clear = app.buttons["Xóa tìm kiếm"].firstMatch
        tap(clear, app: app)
        search.tap()
        search.typeText("Muôn Kiếp Nhân Sinh")
        XCTAssertTrue(app.staticTexts["Không tìm thấy bài viết phù hợp."].firstMatch.waitForExistence(timeout: 20))
        XCTAssertEqual(app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@ AND label CONTAINS[cd] %@", "Đọc ngay", "Muôn Kiếp Nhân Sinh")).count, 0)
        evidence("native-web-only-search-empty", app: app)
        tap(clear, app: app)
        search.tap()
        search.typeText("Kinh Địa Tạng Bồ Tát Bổn Nguyện Giảng Giải")
        XCTAssertTrue(book.waitForExistence(timeout: 20), "Normal offline catalog must recover after clearing the excluded title")
    }

    @MainActor
    func testLightDarkSettingsAndGuestDeepLinkNavigation() {
        let app = launchGuest()
        for (label, theme) in [("Tối", "dark"), ("Trắng", "light")] {
            openSettings(app, captureNavigationEvidence: false)
            openAppearance(app)
            let choice = labelledToggle(label, app: app)
            revealContentControl(choice, app: app)
            tap(choice, app: app)
            waitUntil("Selected theme must become active") { self.checked(self.labelledToggle(label, app: app)) == true }
            let summary = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Giao diện & ngôn ngữ " + label)).firstMatch
            XCTAssertTrue(summary.waitForExistence(timeout: 15), "Settings summary must render the selected theme before screenshot")
            evidence("settings-" + theme, app: app)
            navigate("Kinh sách", app: app, captureNavigationEvidence: false)
            let search = app.searchFields["Tìm kiếm bài viết"].firstMatch
            XCTAssertTrue(search.waitForExistence(timeout: 20), "Fresh library must expose its actual search field")
            let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Điều hướng nhanh", "Quick navigation")).firstMatch
            XCTAssertTrue(navigation.waitForExistence(timeout: 20), "Library search must be checked against the actual footer")
            let searchFrame = search.frame
            let footerFrame = navigation.frame
            guard searchFrame.width > 0 && searchFrame.height > 0 && app.frame.contains(searchFrame)
                && footerFrame.width > 0 && footerFrame.height > 0 && searchFrame.maxY <= footerFrame.minY
                && search.isHittable else {
                evidence("library-search-invalid-geometry-" + theme, app: app)
                XCTFail("Fresh library search must be fully visible and hittable above the actual footer")
                return
            }
            evidence("library-" + theme, app: app)
            navigate("Tu tập", app: app, captureNavigationEvidence: false)
            XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Lần tràng hạt")).firstMatch.waitForExistence(timeout: 20))
            evidence("practice-" + theme, app: app)
        }
        openSettings(app, captureNavigationEvidence: false)
        openAppearance(app)
        for label in ["Tự động", "Trắng", "Be nhạt", "Xám", "Tím nhạt", "Tối"] {
            XCTAssertTrue(labelledToggle(label, app: app).exists, "Settings must expose all six theme choices: \(label)")
        }
        let purple = labelledToggle("Tím nhạt", app: app)
        tap(purple, app: app)
        XCTAssertEqual(checked(purple), true)
        evidence("settings-purple-six-choice-grid", app: app)
        app.terminate()
        app.launch()
        deferStartupNotificationPrompt(app, timeout: 7)
        openSettings(app, captureNavigationEvidence: false)
        openAppearance(app)
        XCTAssertEqual(checked(labelledToggle("Tím nhạt", app: app)), true, "The selected app palette must survive a native relaunch")
        let automatic = labelledToggle("Tự động", app: app)
        tap(automatic, app: app)
        XCTAssertEqual(checked(automatic), true)
        tap(labelledToggle("Trắng", app: app), app: app)
    }

    @MainActor
    func testMeditationPauseResumeSurvivesNativeBackgrounding() {
        let app = launchGuest()
        navigate("Tu tập", app: app)
        tap(app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Thiền định")).firstMatch, app: app)
        tap(app.buttons["Bắt đầu thiền"].firstMatch, app: app)
        tap(app.buttons["Tạm dừng"].firstMatch, app: app)
        let resume = app.buttons["Tiếp tục"].firstMatch
        XCTAssertTrue(resume.waitForExistence(timeout: 10))
        evidence("meditation-paused", app: app)
        XCUIDevice.shared.press(.home)
        app.activate()
        deferStartupNotificationPrompt(app, timeout: 7)
        XCTAssertTrue(resume.waitForExistence(timeout: 15), "Explicit pause must remain after native background/foreground")
        tap(resume, app: app)
        XCTAssertTrue(app.buttons["Tạm dừng"].firstMatch.waitForExistence(timeout: 10))
        evidence("meditation-resumed", app: app)
    }
}

final class NativePersonalReminderTests: NativeGuestUITestCase {
    @MainActor
    private func waitPersonalUntil(_ message: String, timeout: TimeInterval = 15, _ condition: @escaping () -> Bool) {
        if condition() { return }
        waitUntil(message, timeout: timeout, condition)
    }

    @MainActor
    private func existsOrWait(_ element: XCUIElement, timeout: TimeInterval) -> Bool {
        element.exists || element.waitForExistence(timeout: timeout)
    }

    @MainActor
    private func allowPersonalNotificationPermission(_ app: XCUIApplication) {
        let sound = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Âm thanh & rung thông báo Âm thanh:")).firstMatch
        reveal(sound, app: app)
        tap(sound, app: app)
        let send = app.buttons["🔔 Gửi thử thông báo mẫu"].firstMatch
        tap(send, app: app)
        // Cả suite dùng cùng bản cài; ca gửi thử trước đó có thể đã xin quyền thành công.
        allowExpectedNotificationPermission(app, required: false)
        XCTAssertTrue(send.waitForExistence(timeout: 20), "Native test scheduling must finish before opening personal reminders")
    }

    @MainActor
    private func openPersonal(_ app: XCUIApplication, requestPermission: Bool = false) {
        if requestPermission { allowPersonalNotificationPermission(app) }
        let enabled = app.switches["Ngày Lễ Cá Nhân"].firstMatch
        let enabledExists = enabled.exists
        let enabledFrame = enabledExists ? enabled.frame : .zero
        if !enabledExists || enabledFrame.width == 0 || enabledFrame.height == 0 {
            let summary = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Ngày lễ cá nhân ")).firstMatch
            tap(summary, app: app)
        }
        reveal(enabled, app: app)
        XCTAssertEqual(checked(enabled), true, "Personal reminders must be enabled for these scenarios")
    }

    @MainActor
    private func relaunchPersonal(_ app: XCUIApplication, captureNavigationEvidence: Bool = true) {
        app.terminate()
        app.launch()
        waitForStartupCoverToClear(app)
        deferStartupNotificationPrompt(app, timeout: 7)
        XCTAssertTrue(existsOrWait(app.links["Cá nhân"].firstMatch, timeout: 30))
        openSettings(app, captureNavigationEvidence: captureNavigationEvidence)
        openPersonal(app)
    }

    @MainActor
    private func namedControl(_ caption: String, app: XCUIApplication) -> XCUIElement {
        dismissPersonalKeyboard(app)
        let matches = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", caption))
        // WebKit iOS có thể xuất HTML select thành Other có value, không nhất thiết PopUpButton.
        let findControl = { () -> XCUIElement? in
            var fallback: XCUIElement?
            for element in matches.allElementsBoundByIndex {
                // Một snapshot cho các thuộc tính cùng candidate; không giữ qua reveal/tap/wait.
                let type: XCUIElement.ElementType
                let frame: CGRect
                let value: String?
                let label: String
                if let snapshot = try? element.snapshot() {
                    type = snapshot.elementType
                    frame = snapshot.frame
                    value = snapshot.value as? String
                    label = snapshot.label
                } else {
                    // Nếu snapshot không có, giữ cả thứ tự short-circuit của đường đọc cũ.
                    type = element.elementType
                    guard type != .staticText else { continue }
                    frame = element.frame
                    guard frame.width > 0 && frame.height > 0 else { continue }
                    value = element.value as? String
                    guard value.map({ !$0.isEmpty }) ?? false else { continue }
                    label = element.label
                }
                // Caption Other không có value; select Other có value dù AX nội bộ chỉ cao 35pt.
                guard type != .staticText else { continue }
                guard frame.width > 0 && frame.height > 0 &&
                    (value.map { !$0.isEmpty } ?? false) else { continue }
                if fallback == nil { fallback = element }
                if label == caption { return element }
            }
            return fallback
        }
        var found = findControl()
        if found == nil {
            // Offscreen controls may be absent from AX until their caption is revealed.
            reveal(matches.firstMatch, app: app)
            found = findControl()
        }
        guard let control = found else {
            evidence("missing-labelled-control-" + caption, app: app)
            XCTFail("Expected a labelled interactive control for \(caption)")
            return matches.firstMatch
        }
        reveal(control, app: app)
        return control
    }

    @MainActor
    private func finishNativePicker(_ app: XCUIApplication) {
        let done = app.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray)).firstMatch
        XCTAssertTrue(existsOrWait(done, timeout: 10), "Native picker must expose its real Done action")
        done.tap()
    }

    @MainActor
    private func dismissPersonalKeyboard(_ app: XCUIApplication) {
        guard app.keyboards.firstMatch.exists else { return }
        // Nút Done của input accessory đóng bàn phím, không gửi form bằng phím Return.
        let done = app.toolbars.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray)).firstMatch
        XCTAssertTrue(existsOrWait(done, timeout: 5), "Focused personal-event field must expose keyboard Done")
        done.tap()
        waitPersonalUntil("Personal-event keyboard must dismiss before scrolling controls") { !app.keyboards.firstMatch.exists }
    }

    @MainActor
    private func selectPersonalSegment(_ label: String, app: XCUIApplication) {
        dismissPersonalKeyboard(app)
        // HTML button aria-pressed được WebKit iOS xuất thành Switch, không phải UIKit Button.
        let choice = labelledToggle(label, app: app)
        reveal(choice, app: app)
        let selected = checked(choice)
        XCTAssertNotNil(selected, "Personal segmented control must expose its actual pressed state")
        if selected != true { choice.tap() }
        waitPersonalUntil("Personal segmented control must retain selected state \(label)") { self.checked(app.switches[label].firstMatch) == true }
    }

    @MainActor
    private func selectWebDialogOption(_ dialog: XCUIElement, option: String, app: XCUIApplication) {
        let close = dialog.buttons["Đóng bảng chọn"].firstMatch
        XCTAssertTrue(existsOrWait(close, timeout: 5), "Actual web select dialog must expose its close control")
        let header = dialog.otherElements.matching(NSPredicate(format: "label IN %@", ["biểu ngữ", "banner"] as NSArray)).firstMatch
        XCTAssertTrue(existsOrWait(header, timeout: 5), "Web select must expose its complete fixed header")
        let choice = dialog.switches[option].firstMatch
        for _ in 0..<14 {
            let viewport = app.frame
            let bounds = dialog.frame.intersection(viewport)
            let headerFrame = header.frame
            guard headerFrame.width > 0 && headerFrame.height > 0 && bounds.contains(headerFrame) else {
                XCTFail("Actual web select header must remain fully visible")
                return
            }
            let contentTop = headerFrame.maxY
            if choice.exists {
                let frame = choice.frame
                if frame.width > 0 && frame.height > 0 && frame.minY >= contentTop
                    && bounds.contains(frame) && choice.isHittable {
                    choice.tap()
                    waitPersonalUntil("Selecting a web dialog option must close that dialog") { !dialog.exists }
                    return
                }
                // AX làm phẳng div overflow: chỉ kéo trong các hàng thực đang thấy và hittable,
                // không dùng toàn bộ backdrop làm khung cuộn. Bước nhỏ dần để không vượt hàng đích.
                var snapshotVisibleRows: [CGRect]?
                if let snapshot = try? dialog.snapshot() {
                    var pending = snapshot.children
                    pending.reverse()
                    var rowSnapshots: [(label: String, frame: CGRect)] = []
                    var labels = Set<String>()
                    var complete = true
                    while let node = pending.popLast() {
                        if node.elementType == .switch {
                            let label = node.label
                            if label.isEmpty || !labels.insert(label).inserted {
                                complete = false
                                break
                            }
                            rowSnapshots.append((label: label, frame: node.frame))
                        }
                        pending.append(contentsOf: node.children.reversed())
                    }
                    let liveRows = dialog.switches
                    if complete && !rowSnapshots.isEmpty && liveRows.count == rowSnapshots.count {
                        var frames: [CGRect] = []
                        for row in rowSnapshots {
                            let rect = row.frame
                            guard rect.width > 0 && rect.height > 0 && rect.minY >= contentTop &&
                                bounds.contains(rect) else { continue }
                            let matches = liveRows.matching(NSPredicate(format: "label == %@", row.label))
                            guard matches.count == 1 else {
                                complete = false
                                break
                            }
                            let liveRow = matches.firstMatch
                            guard liveRow.frame == rect else {
                                complete = false
                                break
                            }
                            if liveRow.isHittable { frames.append(rect) }
                        }
                        if complete { snapshotVisibleRows = frames }
                    }
                }
                let visibleRows: [CGRect]
                if let frames = snapshotVisibleRows {
                    visibleRows = frames
                } else {
                    visibleRows = dialog.switches.allElementsBoundByIndex.compactMap { row -> CGRect? in
                        let rect = row.frame
                        return rect.width > 0 && rect.height > 0 && rect.minY >= contentTop &&
                            bounds.contains(rect) && row.isHittable ? rect : nil
                    }
                }
                let scrollArea = visibleRows.reduce(CGRect.null) { $0.union($1) }
                guard !scrollArea.isNull && scrollArea.height > 0 else {
                    evidence("missing-web-select-scroll-area", app: app)
                    XCTFail("Web select scrolling requires actual visible option rows below its fixed header")
                    return
                }
                if scrollArea.contains(frame) && choice.isHittable {
                    choice.tap()
                    waitPersonalUntil("Selecting a web dialog option must close that dialog") { !dialog.exists }
                    return
                }
                let movingUp: Bool
                if frame.maxY > scrollArea.maxY { movingUp = true }
                else if frame.minY < scrollArea.minY { movingUp = false }
                else {
                    XCTFail("Fully visible requested web select option must be hittable")
                    return
                }
                let delta = min(abs(frame.midY - scrollArea.midY), scrollArea.height / 2)
                guard delta > 0 else {
                    XCTFail("Centered requested web select option must be hittable")
                    return
                }
                let startY = scrollArea.midY + (movingUp ? delta / 2 : -delta / 2)
                let endY = scrollArea.midY + (movingUp ? -delta / 2 : delta / 2)
                let x = (scrollArea.midX - viewport.minX) / viewport.width
                let start = app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: (startY - viewport.minY) / viewport.height))
                let end = app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: (endY - viewport.minY) / viewport.height))
                start.press(forDuration: 0.05, thenDragTo: end)
            } else {
                XCTFail("Requested option must exist inside the actual web select dialog")
                return
            }
        }
        evidence("unreachable-web-select-option-" + option, app: app)
        XCTFail("Requested web select option must become visible and hittable within bounded scrolling")
    }

    @MainActor
    private func select(_ caption: String, option: String, app: XCUIApplication) {
        if caption == "Chu kỳ:" {
            selectPersonalSegment(option, app: app)
            return
        }
        let control = namedControl(caption, app: app)
        if (control.value as? String) == option { return }
        control.tap()
        let webDialog = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ AND (label CONTAINS %@ OR label CONTAINS %@)", caption, "hộp thoại web", "web dialog")).firstMatch
        if existsOrWait(webDialog, timeout: 2) {
            selectWebDialogOption(webDialog, option: option, app: app)
            waitPersonalUntil("Web select must retain the chosen option \(option)") { (control.value as? String) == option }
            return
        }
        let wheel = app.pickerWheels.firstMatch
        if existsOrWait(wheel, timeout: 2) {
            wheel.adjust(toPickerWheelValue: option)
            finishNativePicker(app)
        } else {
            // Chọn nút thật trong popover của UIKit; không chạm option Switch ẩn của WebKit.
            let choice = app.buttons.matching(identifier: option).firstMatch
            XCTAssertTrue(existsOrWait(choice, timeout: 10), "Native select popover must expose the requested option button")
            choice.tap()
        }
        waitPersonalUntil("Native select must retain the chosen option \(option)") { (control.value as? String) == option }
    }

    @MainActor
    private func replaceName(_ text: String, app: XCUIApplication, fieldLabel: String = "Tên ngày lễ *") {
        let field = app.textFields[fieldLabel].firstMatch
        // WebKit can report the input as hittable while it is behind the fixed header.
        if fieldLabel == "Tên ngày lễ *" { revealContentControl(field, app: app) }
        else { reveal(field, app: app) }
        field.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertTrue(existsOrWait(app.keyboards.firstMatch, timeout: 10),
                      "Tapping the visible title field must open the native keyboard before typing")
        if let existing = field.value as? String, !existing.isEmpty, existing != (field.placeholderValue ?? "") {
            let bounds = field.frame
            let viewport = app.frame
            let keyboard = app.keyboards.firstMatch.frame
            guard bounds.width > 0 && bounds.height > 0 && viewport.contains(bounds)
                && bounds.maxY <= keyboard.minY && field.isHittable else {
                evidence("invalid-personal-title-selection-target", app: app)
                XCTFail("Title selection must target the visible field above the keyboard")
                return
            }
            // These short fixture titles fit the visible field. Tap the trailing
            // padding to place the caret at the end, then use real keyboard Delete.
            app.coordinate(withNormalizedOffset: CGVector(dx: (bounds.maxX - 16 - viewport.minX) / viewport.width,
                dy: (bounds.midY - viewport.minY) / viewport.height)).tap()
            field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: existing.count))
            let titleIsEmpty = { () -> Bool in
                guard let value = field.value as? String else { return false }
                if value.isEmpty { return true }
                guard let placeholder = field.placeholderValue, !placeholder.isEmpty else { return false }
                // WK AX may expose the placeholder as the value of an empty field.
                return value == placeholder
            }
            waitPersonalUntil("Real keyboard deletion must clear the complete existing title") { titleIsEmpty() }
            XCTAssertTrue(titleIsEmpty(), "Replacement cannot continue with any old title characters")
        }
        field.typeText(text)
        waitPersonalUntil("Personal-event title must settle to the exact full typed value") { (field.value as? String) == text }
        XCTAssertEqual(field.value as? String, text)
    }

    @MainActor
    private func saveEvent(_ title: String, app: XCUIApplication, expectsAddedDialog: Bool = true) {
        dismissPersonalKeyboard(app)
        let saveButton = app.buttons["Lưu ngày lễ"].firstMatch
        reveal(saveButton, app: app)
        let appFrame = app.frame
        var contentFrame = appFrame
        let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Điều hướng nhanh", "Quick navigation")).firstMatch
        if navigation.exists {
            let footer = navigation.frame
            if footer.minY > contentFrame.minY && footer.minY < contentFrame.maxY { contentFrame.size.height = footer.minY - contentFrame.minY }
        }
        let buttonFrame = saveButton.frame
        XCTAssertGreaterThanOrEqual(buttonFrame.width, 44, "Actual Save control must retain its minimum touch width")
        XCTAssertGreaterThanOrEqual(buttonFrame.height, 44, "Actual Save control must retain its minimum touch height")
        let keyboard = app.keyboards.firstMatch
        guard contentFrame.contains(buttonFrame), !keyboard.exists || !keyboard.frame.intersects(buttonFrame) else {
            evidence("personal-save-invalid-first-gesture-geometry", app: app)
            XCTFail("Actual Save control must be fully visible above the footer and clear of the keyboard")
            return
        }
        saveButton.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.08)
        let closed = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            !app.textFields["Tên ngày lễ *"].firstMatch.exists
        }, object: NSObject())
        if XCTWaiter.wait(for: [closed], timeout: 15) != .completed {
            evidence("personal-save-first-tap-failed", app: app)
            // Lần chạm thứ hai chỉ lấy bằng chứng; không đổi thất bại lưu lần đầu thành PASS.
            let save = app.buttons["Lưu ngày lễ"].firstMatch
            if save.exists {
                var viewport = app.frame
                let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Điều hướng nhanh", "Quick navigation")).firstMatch
                if navigation.exists {
                    let footer = navigation.frame
                    if footer.minY > viewport.minY && footer.minY < viewport.maxY { viewport.size.height = footer.minY - viewport.minY }
                }
                let frame = save.frame
                if frame.width > 0 && frame.height > 0 && viewport.contains(frame) {
                    let appFrame = app.frame
                    app.coordinate(withNormalizedOffset: CGVector(dx: (frame.midX - appFrame.minX) / appFrame.width,
                        dy: (frame.midY - appFrame.minY) / appFrame.height)).tap()
                    let diagnosticClosed = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
                        !app.textFields["Tên ngày lễ *"].firstMatch.exists
                    }, object: NSObject())
                    let didClose = XCTWaiter.wait(for: [diagnosticClosed], timeout: 10) == .completed
                    evidence("personal-save-diagnostic-second-tap-\(didClose ? "closed" : "open")", app: app)
                } else {
                    evidence("personal-save-diagnostic-invalid-geometry", app: app)
                }
            }
            XCTFail("A valid save must close the draft after one tap; diagnostic second tap cannot satisfy this requirement")
            return
        }
        // Only adding shows this modal; editing updates the existing row and displays inline feedback.
        if expectsAddedDialog {
            let savedAlert = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Đã thêm ngày lễ cá nhân")).firstMatch
            XCTAssertTrue(savedAlert.waitForExistence(timeout: 15), "One Save tap must show the actual success dialog")
            XCTAssertTrue(savedAlert.staticTexts["Ngày lễ đã được lưu trên thiết bị."].firstMatch.exists)
            let acknowledge = savedAlert.buttons["Đóng"].firstMatch
            XCTAssertTrue(acknowledge.isHittable)
            acknowledge.tap()
            waitPersonalUntil("Acknowledging Save must restore the saved list") { !savedAlert.exists }
        }
        XCTAssertFalse(app.textFields["Tên ngày lễ *"].firstMatch.exists, "The saved draft must remain closed after acknowledgement")
        XCTAssertTrue(existsOrWait(app.staticTexts[title].firstMatch, timeout: 15))
    }

    @MainActor
    private func addEvent(_ title: String, solar: Bool, day: Int, month: Int, app: XCUIApplication) {
        tap(app.buttons["+ Thêm ngày lễ kỷ niệm"].firstMatch, app: app)
        let nameField = app.textFields["Tên ngày lễ *"].firstMatch
        guard nameField.waitForExistence(timeout: 15) else {
            evidence("personal-add-first-tap-failed", app: app)
            XCTFail("One Add tap must open the actual personal-event title field before typing")
            return
        }
        replaceName(title, app: app)
        if solar { selectPersonalSegment("Dương lịch", app: app) }
        select("Chu kỳ:", option: "Hàng năm", app: app)
        select(solar ? "Ngày Dương:" : "Ngày Âm lịch:", option: String(day), app: app)
        select(solar ? "Tháng Dương:" : "Tháng Âm lịch:", option: "Tháng \(month)", app: app)
        saveEvent(title, app: app)
    }

    @MainActor
    private func editEvent(_ title: String, app: XCUIApplication) {
        let name = app.textFields["Tên ngày lễ *"].firstMatch
        if name.exists && (name.value as? String) == title { return }
        let summary = app.staticTexts[title].firstMatch
        reveal(summary, app: app)
        let titleFrame = summary.frame
        let viewport = app.frame
        let edits = app.buttons.matching(identifier: "Sửa").allElementsBoundByIndex
        let matchingEdits = edits.filter {
            let frame = $0.frame
            return frame.width > 0 && frame.height > 0 && viewport.contains(frame) &&
                frame.minY < titleFrame.maxY && frame.maxY > titleFrame.minY &&
                frame.midX > titleFrame.midX && $0.isHittable
        }
        guard matchingEdits.count == 1, let edit = matchingEdits.first else {
            XCTFail("Expected Edit action beside the named QA event \(title)")
            return
        }
        revealContentControl(edit, app: app)
        let revealedTitleFrame: CGRect
        let revealedEditFrame: CGRect
        let summaryExists: Bool
        let editExists: Bool
        if let titleSnapshot = try? summary.snapshot(), let editSnapshot = try? edit.snapshot() {
            revealedTitleFrame = titleSnapshot.frame
            revealedEditFrame = editSnapshot.frame
            summaryExists = true
            editExists = true
        } else {
            revealedTitleFrame = summary.frame
            revealedEditFrame = edit.frame
            summaryExists = summary.exists
            editExists = edit.exists
        }
        guard summaryExists && editExists && revealedTitleFrame.width > 0 && revealedTitleFrame.height > 0
            && revealedEditFrame.minY < revealedTitleFrame.maxY && revealedEditFrame.maxY > revealedTitleFrame.minY
            && revealedEditFrame.midX > revealedTitleFrame.midX && edit.isHittable else {
            evidence("lost-personal-edit-row-association", app: app)
            XCTFail("Revealed Edit must remain beside the named QA event \(title)")
            return
        }
        // Tap the measured row after scrolling. A WebKit accessibility tap can scroll
        // again while resolving a repeated button label.
        let origin = app.coordinate(withNormalizedOffset: .zero)
        origin.withOffset(CGVector(dx: revealedEditFrame.midX - viewport.minX,
                                   dy: revealedEditFrame.midY - viewport.minY)).tap()
        guard existsOrWait(name, timeout: 15) else {
            evidence("personal-edit-did-not-open", app: app)
            XCTFail("One tap must open the editor for \(title)")
            return
        }
        XCTAssertEqual(name.value as? String, title)
    }

    @MainActor
    private func collapseEditor(_ app: XCUIApplication) {
        tap(app.buttons["Thu gọn"].firstMatch, app: app)
        waitPersonalUntil("Unchanged editor must collapse") { !app.textFields["Tên ngày lễ *"].firstMatch.exists }
    }

    @MainActor
    private func deleteEvent(_ title: String, cancelFirst: Bool = false, app: XCUIApplication) {
        editEvent(title, app: app)
        let delete = app.buttons["Xóa ngày lễ"].firstMatch
        let dialog = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Xóa lịch cá nhân?,")).firstMatch
        let namedEvent = dialog.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "“\(title)”")).firstMatch
        for action in (cancelFirst ? ["Giữ lại", "Xóa lịch"] : ["Xóa lịch"]) {
            revealContentControl(delete, app: app)
            delete.tap()
            XCTAssertTrue(namedEvent.waitForExistence(timeout: 10), "The confirmation must name the event being changed")
            let button = dialog.buttons[action].firstMatch
            XCTAssertTrue(button.isHittable)
            button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            let closed = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in !dialog.exists }, object: NSObject())
            if XCTWaiter.wait(for: [closed], timeout: 3) == .timedOut && namedEvent.exists && button.isHittable {
                button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            }
            waitPersonalUntil("The named delete confirmation must close after choosing \(action)") { !dialog.exists }
            if action == "Giữ lại" {
                XCTAssertTrue(app.staticTexts[title].firstMatch.exists, "Cancel deletion must retain the named saved event")
            }
        }
        waitPersonalUntil("Confirmed deletion must remove only the named QA event") { !app.staticTexts[title].firstMatch.exists }
    }

    @MainActor
    private func homePersonalDialog(_ app: XCUIApplication) -> XCUIElement {
        app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Quản lý Ngày Lễ Cá Nhân")).firstMatch
    }

    @MainActor
    private func openHomePersonal(_ app: XCUIApplication) {
        tap(app.buttons["Thêm ngày lễ cá nhân"].firstMatch, app: app)
        XCTAssertTrue(homePersonalDialog(app).waitForExistence(timeout: 15), "Home's actual Add button must open its own anniversary dialog")
        XCTAssertTrue(app.textFields["Tên ngày lễ / Sự kiện *"].firstMatch.exists)
        XCTAssertEqual(app.textFields.matching(identifier: "Tên ngày lễ / Sự kiện *").count, 1, "Repeated Home opens must not stack duplicate editors")
    }

    @MainActor
    private func revealReopenedHomeSavedEvent(_ title: String, app: XCUIApplication) {
        let dialog = homePersonalDialog(app)
        let saved = dialog.staticTexts[title].firstMatch
        let screen = app.frame
        let viewport = screen.intersection(dialog.frame)
        let top = max(viewport.minY, dialog.buttons["Đóng cửa sổ"].firstMatch.frame.maxY)
        let bottom = min(viewport.maxY, dialog.buttons["Lưu ngày lễ"].firstMatch.frame.minY)
        guard bottom > top else {
            evidence("home-reopened-saved-list-no-scroll-area", app: app)
            XCTFail("Home's reopened manager must expose a body between its header and save footer")
            return
        }
        let x = (viewport.midX - screen.minX) / screen.width
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: (top + (bottom - top) * 0.8 - screen.minY) / screen.height))
        let end = app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: (top + (bottom - top) * 0.2 - screen.minY) / screen.height))
        // Reopening starts above the saved list. Run 56 placed persisted rows below
        // the form in its AX tree while the generic frame-based reveal swiped toward the form.
        for _ in 0..<14 {
            if insideViewport(saved, viewport: viewport) { return }
            start.press(forDuration: 0.05, thenDragTo: end)
        }
        evidence("home-reopened-saved-list-unreachable", app: app)
        XCTAssertTrue(saved.exists, "The exact saved Home anniversary must survive reopening")
        XCTAssertTrue(insideViewport(saved, viewport: viewport), "The persisted Home anniversary must be visible and reachable inside the native viewport")
    }

    @MainActor
    private func saveHomePersonal(_ title: String, app: XCUIApplication) {
        dismissPersonalKeyboard(app)
        let save = homePersonalDialog(app).buttons["Lưu ngày lễ"].firstMatch
        reveal(save, app: app)
        XCTAssertTrue(app.frame.contains(save.frame) && save.isHittable, "Home Save must be reachable above the safe-area edge")
        XCTAssertGreaterThanOrEqual(save.frame.width, 44)
        XCTAssertGreaterThanOrEqual(save.frame.height, 44)
        save.tap()
        // Saving from Home is an explicit reminder action and can prompt on a fresh install.
        allowExpectedNotificationPermission(app, required: false)
        let alert = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Đã thêm ngày lễ cá nhân")).firstMatch
        XCTAssertTrue(alert.waitForExistence(timeout: 15), "One Save tap must show Home's actual saved alert")
        alert.buttons["Đóng"].firstMatch.tap()
        waitPersonalUntil("Saved alert must close while Home's manager stays open") { !alert.exists && self.homePersonalDialog(app).exists }
        let saved = homePersonalDialog(app).staticTexts[title].firstMatch
        reveal(saved, app: app)
        XCTAssertTrue(saved.exists, "The exact saved QA anniversary must appear in Home's manager")
        XCTAssertEqual(homePersonalDialog(app).staticTexts.matching(identifier: title).count, 1, "A single Save must create exactly one row")
        let field = app.textFields["Tên ngày lễ / Sự kiện *"].firstMatch
        reveal(field, app: app)
        XCTAssertTrue(field.exists)
        let value = field.value as? String ?? ""
        XCTAssertTrue(value.isEmpty || value == (field.placeholderValue ?? ""), "Home Save must reset its draft without closing the manager")
    }

    @MainActor
    private func deleteHomePersonal(_ title: String, cancelFirst: Bool, app: XCUIApplication) {
        for action in (cancelFirst ? ["Giữ lại", "Xóa lịch"] : ["Xóa lịch"]) {
            tap(homePersonalDialog(app).buttons["Xóa " + title].firstMatch, app: app)
            let confirm = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Xóa lịch cá nhân?")).firstMatch
            XCTAssertTrue(confirm.waitForExistence(timeout: 10))
            XCTAssertTrue(confirm.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "“\(title)”")).firstMatch.exists,
                          "Delete confirmation must identify only this test's event")
            let choice = confirm.buttons[action].firstMatch
            XCTAssertTrue(choice.isHittable)
            choice.tap()
            waitPersonalUntil("Home delete choice must close after one tap") { !confirm.exists }
            if action == "Giữ lại" {
                XCTAssertTrue(homePersonalDialog(app).staticTexts[title].firstMatch.exists)
            }
        }
        waitPersonalUntil("Home deletion must remove the named QA event") { !self.homePersonalDialog(app).staticTexts[title].firstMatch.exists }
    }

    @MainActor
    func testHomePersonalAnniversariesLunarSolarCancelSaveDeleteAndPersistence() {
        let app = launchGuest()
        navigate("Trang chủ", app: app, captureNavigationEvidence: false)
        let suffix = String(UUID().uuidString.prefix(8))
        let lunar = "QA trang chủ âm " + suffix
        let solar = "QA trang chủ dương " + suffix
        let cancelled = "QA chưa lưu " + suffix
        openHomePersonal(app)
        replaceName(cancelled, app: app, fieldLabel: "Tên ngày lễ / Sự kiện *")
        let field = app.textFields["Tên ngày lễ / Sự kiện *"].firstMatch
        XCTAssertTrue(app.frame.contains(field.frame))
        XCTAssertLessThanOrEqual(field.frame.maxY, app.keyboards.firstMatch.frame.minY, "Home's focused title must remain above the native keyboard")
        dismissPersonalKeyboard(app)
        select("Ngày Âm", option: "Ngày 15", app: app)
        select("Tháng Âm", option: "Tháng 7", app: app)
        tap(homePersonalDialog(app).buttons["Đóng cửa sổ"].firstMatch, app: app)
        waitPersonalUntil("Closing the Home draft must dismiss the manager") { !self.homePersonalDialog(app).exists }
        XCTAssertFalse(app.staticTexts[cancelled].firstMatch.exists, "Closing an unsaved draft must not persist an event")
        openHomePersonal(app)
        replaceName(lunar, app: app, fieldLabel: "Tên ngày lễ / Sự kiện *")
        dismissPersonalKeyboard(app)
        XCTAssertEqual(namedControl("Ngày Âm", app: app).value as? String, "Ngày 15", "Reopening must retain the unsaved lunar draft")
        XCTAssertEqual(namedControl("Tháng Âm", app: app).value as? String, "Tháng 7")
        saveHomePersonal(lunar, app: app)
        replaceName(solar, app: app, fieldLabel: "Tên ngày lễ / Sự kiện *")
        selectPersonalSegment("Dương lịch", app: app)
        select("Ngày Dương", option: "Ngày 07", app: app)
        select("Tháng Dương", option: "Tháng 11", app: app)
        saveHomePersonal(solar, app: app)
        tap(homePersonalDialog(app).buttons["Đóng cửa sổ"].firstMatch, app: app)
        waitPersonalUntil("Home must remain usable after closing its manager") { !self.homePersonalDialog(app).exists }
        reveal(app.staticTexts[lunar].firstMatch, app: app)
        XCTAssertTrue(app.staticTexts[lunar].firstMatch.exists)
        XCTAssertTrue(app.staticTexts[solar].firstMatch.exists)
        evidence("home-personal-lunar-solar-saved", app: app)
        app.terminate()
        app.launch()
        waitForStartupCoverToClear(app)
        deferStartupNotificationPrompt(app, timeout: 7)
        navigate("Trang chủ", app: app, captureNavigationEvidence: false)
        openHomePersonal(app)
        revealReopenedHomeSavedEvent(lunar, app: app)
        XCTAssertTrue(homePersonalDialog(app).staticTexts[lunar].firstMatch.exists, "Home lunar anniversary must survive a relaunch")
        revealReopenedHomeSavedEvent(solar, app: app)
        XCTAssertTrue(homePersonalDialog(app).staticTexts[solar].firstMatch.exists, "Home solar anniversary must survive a relaunch")
        deleteHomePersonal(solar, cancelFirst: true, app: app)
        deleteHomePersonal(lunar, cancelFirst: false, app: app)
        tap(homePersonalDialog(app).buttons["Đóng cửa sổ"].firstMatch, app: app)
        waitPersonalUntil("Cleanup must leave Home without a modal") { !self.homePersonalDialog(app).exists }
        app.terminate()
        app.launch()
        waitForStartupCoverToClear(app)
        deferStartupNotificationPrompt(app, timeout: 7)
        navigate("Trang chủ", app: app, captureNavigationEvidence: false)
        openHomePersonal(app)
        XCTAssertFalse(homePersonalDialog(app).staticTexts[lunar].firstMatch.exists)
        XCTAssertFalse(homePersonalDialog(app).staticTexts[solar].firstMatch.exists)
        XCTAssertFalse(homePersonalDialog(app).staticTexts[cancelled].firstMatch.exists)
        tap(homePersonalDialog(app).buttons["Đóng cửa sổ"].firstMatch, app: app)
        evidence("home-personal-crud-cleanup-persisted", app: app)
    }

    @MainActor
    func testPersonalLunarPickerWithMotionDisabled() {
        let app = launchGuest()
        openSettings(app, captureNavigationEvidence: false)
        openAppearance(app)
        guard let originalMotion = checked(app.switches["Hiệu ứng chuyển động"].firstMatch) else {
            XCTFail("Actual motion switch must expose its initial state")
            return
        }
        setMotion(false, app: app)
        openPersonal(app)
        let lunar = "QA bảng chọn ngày âm"
        addEvent(lunar, solar: false, day: 15, month: 7, app: app)
        editEvent(lunar, app: app)
        XCTAssertEqual(namedControl("Ngày Âm lịch:", app: app).value as? String, "15")
        XCTAssertEqual(namedControl("Tháng Âm lịch:", app: app).value as? String, "Tháng 7")
        evidence("personal-lunar-picker-motion-disabled", app: app)
        collapseEditor(app)
        deleteEvent(lunar, app: app)
        openAppearance(app)
        setMotion(originalMotion, app: app)
    }

    @MainActor
    func testPersonalLunarSolarCrudInvalidDateCancelAndPersistence() {
        let app = launchGuest()
        openSettings(app, captureNavigationEvidence: false)
        openPersonal(app, requestPermission: true)
        let lunar = "QA ngày âm cá nhân"
        let solar = "QA ngày dương cá nhân"
        let edited = "QA ngày dương đã sửa"
        addEvent(lunar, solar: false, day: 15, month: 7, app: app)
        addEvent(solar, solar: true, day: 7, month: 11, app: app)
        editEvent(solar, app: app)
        replaceName(edited, app: app)
        saveEvent(edited, app: app, expectsAddedDialog: false)
        XCTAssertFalse(app.staticTexts[solar].firstMatch.exists, "Editing must replace the original row, not add a duplicate")
        relaunchPersonal(app, captureNavigationEvidence: false)
        editEvent(lunar, app: app)
        XCTAssertEqual(namedControl("Ngày Âm lịch:", app: app).value as? String, "15")
        XCTAssertEqual(namedControl("Tháng Âm lịch:", app: app).value as? String, "Tháng 7")
        collapseEditor(app)
        editEvent(edited, app: app)
        XCTAssertEqual(namedControl("Ngày Dương:", app: app).value as? String, "7")
        XCTAssertEqual(namedControl("Tháng Dương:", app: app).value as? String, "Tháng 11")
        select("Ngày Dương:", option: "31", app: app)
        select("Tháng Dương:", option: "Tháng 2", app: app)
        tap(app.buttons["Lưu ngày lễ"].firstMatch, app: app)
        let invalid = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Ngày dương lịch không hợp lệ.")).firstMatch
        XCTAssertTrue(existsOrWait(invalid, timeout: 15), "31 February must be rejected through the actual UI")
        tap(app.buttons["Đóng"].firstMatch, app: app)
        XCTAssertEqual(app.textFields["Tên ngày lễ *"].firstMatch.value as? String, edited, "Invalid draft must retain its text")
        evidence("personal-invalid-date-retained", app: app)
        // Rời bản nháp chưa hợp lệ không được ghi đè ngày đã lưu trước đó.
        relaunchPersonal(app, captureNavigationEvidence: false)
        editEvent(edited, app: app)
        XCTAssertEqual(namedControl("Ngày Dương:", app: app).value as? String, "7")
        XCTAssertEqual(namedControl("Tháng Dương:", app: app).value as? String, "Tháng 11")
        collapseEditor(app)
        let before = namedControl("Nhắc trước ngày lễ", app: app)
        XCTAssertEqual(checked(before), true)
        before.tap()
        waitPersonalUntil("The timing draft must reflect the disabled before-reminder checkbox") { self.checked(before) == false }
        tap(app.buttons["Hủy"].firstMatch, app: app)
        waitPersonalUntil("Cancel timing changes must restore the saved setting") { self.checked(before) == true }
        deleteEvent(edited, cancelFirst: true, app: app)
        relaunchPersonal(app, captureNavigationEvidence: false)
        editEvent(lunar, app: app)
        XCTAssertEqual(namedControl("Ngày Âm lịch:", app: app).value as? String, "15")
        XCTAssertEqual(namedControl("Tháng Âm lịch:", app: app).value as? String, "Tháng 7")
        XCTAssertFalse(app.staticTexts[edited].firstMatch.exists, "The solar event must stay deleted after relaunch")
        deleteEvent(lunar, app: app)
        relaunchPersonal(app, captureNavigationEvidence: false)
        XCTAssertFalse(app.staticTexts[edited].firstMatch.exists)
        XCTAssertFalse(app.staticTexts[lunar].firstMatch.exists)
        evidence("personal-crud-persisted-deletion", app: app)
    }

    @MainActor
    private func setReminderTime(_ fire: Date, app: XCUIApplication) {
        let field = namedControl("Nhắc trong ngày lễ — Giờ nhắc:", app: app)
        field.tap()
        let wheels = app.pickerWheels
        XCTAssertTrue(existsOrWait(wheels.firstMatch, timeout: 10), "Actual native time picker must open")
        XCTAssertTrue(wheels.count == 2 || wheels.count == 3, "Time picker must expose hour/minute and optional AM/PM wheels")
        let calendar = Calendar.current
        let hour = calendar.component(.hour, from: fire)
        let minute = calendar.component(.minute, from: fire)
        let hourWheel = wheels.element(boundBy: 0)
        let minuteWheel = wheels.element(boundBy: 1)
        let selectedHour = wheels.count == 3 ? (hour % 12 == 0 ? 12 : hour % 12) : hour
        let currentHour = (hourWheel.value as? String) ?? ""
        hourWheel.adjust(toPickerWheelValue: currentHour.hasPrefix("0") ? String(format: "%02d", selectedHour) : String(selectedHour))
        minuteWheel.adjust(toPickerWheelValue: String(format: "%02d", minute))
        if wheels.count == 3 {
            let period = wheels.element(boundBy: 2)
            let current = ((period.value as? String) ?? "").uppercased()
            let vietnamese = current.contains("SA") || current.contains("CH")
            period.adjust(toPickerWheelValue: hour < 12 ? (vietnamese ? "SA" : "AM") : (vietnamese ? "CH" : "PM"))
        }
        finishNativePicker(app)
        let expected = String(format: "%02d:%02d", hour, minute)
        let value = (field.value as? String) ?? ""
        let normalized = value.replacingOccurrences(of: "\u{202f}", with: " ").replacingOccurrences(of: "\u{00a0}", with: " ")
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.dateFormat = "h:mm a"
        let parsed = format.date(from: normalized)
        XCTAssertTrue(normalized == expected || (parsed.map { calendar.component(.hour, from: $0) == hour && calendar.component(.minute, from: $0) == minute } ?? false), "Native time field must show the requested local hour and minute")
        tap(app.buttons["Lưu cài đặt"].firstMatch, app: app)
        XCTAssertTrue(existsOrWait(app.buttons["Lưu cài đặt"].firstMatch, timeout: 30), "Personal reminder scheduling must finish")
        XCTAssertTrue(existsOrWait(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "Nhắc trong ngày lúc " + expected)).firstMatch, timeout: 10))
    }

    @MainActor
    func testPersonalNearFutureReminderDeliversToSystemAndCanBeDeleted() {
        let app = launchGuest()
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        openSettings(app)
        openPersonal(app, requestPermission: true)
        let name = "QA thông báo ngày lễ riêng"
        // Dư bốn phút để thao tác picker thật trên CI; scheduler dùng cùng giờ địa phương của thiết bị.
        let calendar = Calendar.current
        let candidate = Date().addingTimeInterval(240)
        guard let fire = calendar.date(bySetting: .second, value: 0, of: candidate) else {
            XCTFail("Unable to construct the device-local reminder time")
            return
        }
        addEvent(name, solar: true, day: calendar.component(.day, from: fire), month: calendar.component(.month, from: fire), app: app)
        setReminderTime(fire, app: app)
        XCTAssertGreaterThan(fire.timeIntervalSinceNow, 15, "Real UI setup must finish before the scheduled local time")
        evidence("personal-reminder-scheduled", app: app)
        XCUIDevice.shared.press(.home)
        XCTAssertTrue(springboard.wait(for: .runningForeground, timeout: 10))
        let top = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.12, dy: 0.01))
        let bottom = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.12, dy: 0.80))
        top.press(forDuration: 0.1, thenDragTo: bottom)
        let title = "🗓️ Hôm nay: Ngày lễ cá nhân"
        let deliveredTitle = springboard.staticTexts[title].firstMatch
        let deliveredBody = springboard.staticTexts[name].firstMatch
        let grouped = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", title, name)).firstMatch
        waitPersonalUntil("iOS must actually deliver the personal anniversary notification with its exact QA event name", timeout: max(30, fire.timeIntervalSinceNow + 45)) {
            (deliveredTitle.exists && deliveredBody.exists) || grouped.exists
        }
        evidence("personal-reminder-system-received", app: springboard)
        app.activate()
        deferStartupNotificationPrompt(app, timeout: 7)
        openSettings(app)
        openPersonal(app)
        deleteEvent(name, app: app)
        relaunchPersonal(app)
        XCTAssertFalse(app.staticTexts[name].firstMatch.exists, "Cleanup must remove only the synthetic QA anniversary")
        evidence("personal-reminder-cleanup", app: app)
    }
}

final class NativeCrystalDivinationTests: NativeGuestUITestCase {
    @MainActor
    private func crystalReveal(_ element: XCUIElement, app: XCUIApplication) {
        deferStartupNotificationPrompt(app)
        // WKWebView có thể chưa đưa control ngoài màn hình vào AX; phải tìm bằng cuộn trước khi kết luận thiếu.
        var viewport = app.frame
        let dialog = app.otherElements.matching(NSPredicate(format: "label ENDSWITH %@ OR label ENDSWITH %@", "hộp thoại web", "web dialog")).firstMatch
        if dialog.exists {
            // aria-modal ẩn cây AX phía sau; chỉ dùng khung dialog, không truy vấn footer nền.
            viewport = viewport.intersection(dialog.frame)
        } else {
            let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Điều hướng nhanh", "Quick navigation")).firstMatch
            if navigation.exists {
                let frame = navigation.frame
                if frame.width > 0 && frame.minY > viewport.midY && frame.minY < viewport.maxY {
                    // WebKit có thể báo hittable cho nội dung nằm dưới thanh điều hướng fixed.
                    viewport.size.height = frame.minY - viewport.minY
                }
            }
        }
        let keyboard = app.keyboards.firstMatch
        if keyboard.exists {
            let frame = keyboard.frame
            if frame.width > 0 && frame.minY > viewport.minY {
                viewport.size.height = min(viewport.maxY, frame.minY) - viewport.minY
                let toolbar = app.toolbars.firstMatch
                if toolbar.exists {
                    let bar = toolbar.frame
                    if bar.height > 0 && bar.minY > viewport.minY && bar.maxY <= frame.minY {
                        viewport.size.height = min(viewport.maxY, bar.minY) - viewport.minY
                    }
                }
            }
        }
        var gestureTrace: [String] = []
        defer {
            if !gestureTrace.isEmpty {
                let trace = XCTAttachment(string: gestureTrace.joined(separator: "\n"))
                trace.name = "crystal-bounded-reveal-gesture-frames"
                trace.lifetime = .keepAlways
                add(trace)
            }
        }
        func dragContent(up: Bool, attempt: Int) -> Bool {
            let appFrame = app.frame
            let webFrame = app.webViews.firstMatch.frame
            var content = viewport.intersection(appFrame).intersection(webFrame)
            var headerFrame = CGRect.zero
            if dialog.exists {
                content = content.intersection(dialog.frame)
            } else {
                // Tên app giữ nguyên ở VI/EN; hậu tố role do WebKit dịch.
                let header = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Tu Tập Phật Pháp,")).firstMatch
                if header.exists {
                    headerFrame = header.frame
                    if headerFrame.width > 0 && headerFrame.minY <= content.minY &&
                        headerFrame.maxY > content.minY && headerFrame.maxY < content.maxY {
                        let bottom = content.maxY
                        content.origin.y = headerFrame.maxY
                        content.size.height = bottom - content.minY
                    }
                }
            }
            guard !content.isNull && content.width > 0 && content.height > 0 else {
                gestureTrace.append("attempt=\(attempt); direction=\(up ? "up" : "down"); app=\(appFrame); web=\(webFrame); viewport=\(viewport); content=\(content); no safe intersection")
                XCTFail("The scroll gesture needs a visible WebView intersection")
                return false
            }
            let safe = content.insetBy(dx: min(44, content.width / 4), dy: min(44, content.height / 4))
            let upper = CGPoint(x: safe.midX, y: safe.minY + safe.height * 0.2)
            let lower = CGPoint(x: safe.midX, y: safe.minY + safe.height * 0.8)
            let from = up ? lower : upper
            let to = up ? upper : lower
            gestureTrace.append("attempt=\(attempt); direction=\(up ? "up" : "down"); app=\(appFrame); web=\(webFrame); viewport=\(viewport); header=\(headerFrame); content=\(content); safe=\(safe); from=\(from); to=\(to)")
            XCTAssertTrue(content.contains(from) && content.contains(to), "Both drag endpoints must stay inside visible content")
            let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
            let start = origin.withOffset(CGVector(dx: from.x - appFrame.minX, dy: from.y - appFrame.minY))
            let end = origin.withOffset(CGVector(dx: to.x - appFrame.minX, dy: to.y - appFrame.minY))
            start.press(forDuration: 0.1, thenDragTo: end)
            return true
        }
        for attempt in 0..<14 {
            deferStartupNotificationPrompt(app)
            if element.exists {
                let frame = element.frame
                if frame.width > 0 && frame.height > 0 {
                    if viewport.contains(frame) && element.isHittable { return }
                    if !dragContent(up: frame.midY >= viewport.midY, attempt: attempt) { break }
                    continue
                }
            }
            if !dragContent(up: attempt < 7, attempt: attempt) { break }
        }
        evidence("unreachable-control", app: app)
        XCTAssertTrue(element.exists, "Expected actual native accessibility control after bounded scroll search")
        XCTAssertTrue(insideViewport(element, viewport: viewport), "Control must be visible and reachable inside the native viewport")
    }

    @MainActor
    private func crystalControl(_ query: XCUIElementQuery, phase: String, app: XCUIApplication) -> XCUIElement? {
        crystalReveal(query.firstMatch, app: app)
        let controls = query.allElementsBoundByAccessibilityElement
        guard controls.count == 1, let snapshot = try? controls[0].snapshot() else {
            evidence("crystal-ambiguous-" + phase, app: app)
            XCTFail("Crystal QA requires exactly one real named control: " + phase)
            return nil
        }
        XCTAssertTrue(snapshot.isEnabled && controls[0].isHittable)
        XCTAssertGreaterThanOrEqual(snapshot.frame.width, 44)
        XCTAssertGreaterThanOrEqual(snapshot.frame.height, 44)
        XCTAssertTrue(app.frame.contains(snapshot.frame))
        return controls[0]
    }

    @MainActor
    private func crystalLink(_ title: String, app: XCUIApplication) -> XCUIElementQuery {
        app.links.matching(NSPredicate(format: "label BEGINSWITH[cd] %@", title))
    }

    @MainActor
    private func crystalBack(until marker: XCUIElementQuery, phase: String, app: XCUIApplication) {
        let back = app.buttons.matching(NSPredicate(format: "label IN %@", ["Quay lại", "Quay lại Tu Tập", "Quay lại Trang chủ"] as NSArray))
        guard let button = crystalControl(back, phase: phase, app: app) else { return }
        button.tap()
        XCTAssertTrue(marker.firstMatch.waitForExistence(timeout: 20), "Back must reach its next actual state before another action: " + phase)
    }

    @MainActor
    func testNativeCrystalFirstCastingActionsAndBundledAudio() {
        let app = launchGuest(startupPromptTimeout: 45)
        deferStartupNotificationPrompt(app)
        navigate("Tu tập", app: app, captureNavigationEvidence: false)
        deferStartupNotificationPrompt(app)
        guard let quan = crystalControl(crystalLink("Quan Âm Linh Xăm", app: app), phase: "quan-link", app: app) else { return }
        quan.tap()
        let shake = app.buttons.matching(NSPredicate(format: "label == %@", "Thành tâm lắc ống tre"))
        XCTAssertTrue(shake.firstMatch.waitForExistence(timeout: 20))
        guard let shakeButton = crystalControl(shake, phase: "shake", app: app) else { return }
        evidence("crystal-quan-tube-before-real-shake", app: app)
        shakeButton.tap()
        // The real animation plus its transition lasts over 2.7 seconds; never force a result or a timer.
        let firstCoins = app.buttons.matching(NSPredicate(format: "label == %@", "Tung đồng tiền (Lần 1 / 3)"))
        XCTAssertTrue(firstCoins.firstMatch.waitForExistence(timeout: 20))
        let numbered = app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "^THẺ XĂM SỐ ([1-9]|[1-9][0-9]|100)$"))
        XCTAssertEqual(numbered.allElementsBoundByAccessibilityElement.count, 1, "Xin keo must retain the actual landed stick number")
        guard let toss = crystalControl(firstCoins, phase: "coins-first-toss", app: app) else { return }
        evidence("crystal-quan-coins-before-first-toss", app: app)
        toss.tap()
        let secondCoins = app.buttons.matching(NSPredicate(format: "label == %@", "Tung đồng tiền (Lần 2 / 3)"))
        XCTAssertTrue(secondCoins.firstMatch.waitForExistence(timeout: 20))
        guard crystalControl(secondCoins, phase: "coins-first-toss-settled", app: app) != nil else { return }
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Kết quả Lần 1:")).firstMatch.exists)
        let faces = app.staticTexts.matching(NSPredicate(format: "label IN %@", ["Mặt sấp", "Mặt ngửa"] as NSArray))
        XCTAssertEqual(faces.allElementsBoundByAccessibilityElement.count, 2)
        evidence("crystal-quan-first-coins-settled", app: app)
        crystalBack(until: shake, phase: "quan-back-to-draw", app: app)
        crystalBack(until: crystalLink("Mộc Luân Chiêm Sát", app: app), phase: "quan-exit", app: app)

        guard let moc = crystalControl(crystalLink("Mộc Luân Chiêm Sát", app: app), phase: "moc-link", app: app) else { return }
        moc.tap()
        deferStartupNotificationPrompt(app)
        let confirmationLabel = "Tôi xác nhận đã hành lễ, cúng dường, tác bạch, xưng niệm 1.000 câu và đọc lời thỉnh nguyện."
        let labels = app.staticTexts.matching(NSPredicate(format: "label == %@", confirmationLabel))
        crystalReveal(labels.firstMatch, app: app)
        let label = labels.allElementsBoundByAccessibilityElement
        let switches = app.switches.matching(NSPredicate(format: "label == %@", confirmationLabel)).allElementsBoundByAccessibilityElement
        guard label.count == 1, switches.count == 1,
              let labelSnapshot = try? label[0].snapshot(), let switchSnapshot = try? switches[0].snapshot() else {
            evidence("crystal-moc-confirmation-ambiguous", app: app)
            XCTFail("The actual ritual Switch and its associated visible StaticText must each be unique")
            return
        }
        XCTAssertEqual(labelSnapshot.elementType, .staticText)
        XCTAssertEqual(switchSnapshot.elementType, .switch)
        XCTAssertEqual(labelSnapshot.label, switchSnapshot.label)
        XCTAssertGreaterThanOrEqual(switchSnapshot.frame.width, 44)
        XCTAssertGreaterThanOrEqual(switchSnapshot.frame.height, 44)
        XCTAssertTrue(app.frame.contains(switchSnapshot.frame) && switchSnapshot.frame.contains(labelSnapshot.frame))
        XCTAssertTrue(labelSnapshot.frame.width > 0 && labelSnapshot.frame.height > 0 && app.frame.contains(labelSnapshot.frame))
        XCTAssertEqual(checked(switches[0]), false)
        XCTAssertTrue(switchSnapshot.isEnabled && label[0].isHittable)
        // Native AX reports an invalid activation point for this Switch; tap its observed, associated HTML label.
        label[0].tap()
        XCTAssertEqual(checked(switches[0]), true)
        let enter = app.buttons.matching(NSPredicate(format: "label == %@", "Xác nhận xong — Vào gieo Mộc Luân →"))
        XCTAssertTrue(enter.firstMatch.isEnabled, "The real label tap must enable Enter before proceeding")
        guard let enterButton = crystalControl(enter, phase: "moc-enter-roll", app: app) else { return }
        enterButton.tap()
        let firstRoll = app.buttons.matching(NSPredicate(format: "label == %@", "Gieo 6 Mộc Luân (Lần 1 / 3)"))
        XCTAssertTrue(firstRoll.firstMatch.waitForExistence(timeout: 20))
        guard let roll = crystalControl(firstRoll, phase: "moc-first-roll", app: app) else { return }
        evidence("crystal-moc-six-blocks-before-first-roll", app: app)
        roll.tap()
        let secondRoll = app.buttons.matching(NSPredicate(format: "label == %@", "Gieo 6 Mộc Luân (Lần 2 / 3)"))
        XCTAssertTrue(secondRoll.firstMatch.waitForExistence(timeout: 20))
        guard crystalControl(secondRoll, phase: "moc-first-roll-settled", app: app) != nil else { return }
        for index in 1...6 {
            let row = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Luân \(index)"))
            crystalReveal(row.firstMatch, app: app)
            XCTAssertEqual(row.allElementsBoundByAccessibilityElement.count, 1, "Each actual crystal block needs its own visible label")
            XCTAssertTrue(app.frame.contains(row.firstMatch.frame))
        }
        XCTAssertFalse(app.buttons["Lưu lịch sử"].firstMatch.exists)
        evidence("crystal-moc-six-blocks-first-roll-settled", app: app)
        let ritual = app.staticTexts.matching(NSPredicate(format: "label == %@", "I. ĐẢNH LỄ TAM BẢO VÀ ĐỊA TẠNG BỒ TÁT"))
        crystalBack(until: ritual, phase: "moc-back-to-ritual", app: app)
        crystalBack(until: crystalLink("Quan Âm Linh Xăm", app: app), phase: "moc-exit", app: app)
        // Three required cue playing/timeupdate events and unchanged history are checked by the host, never fake counters.
        evidence("crystal-casting-finished-without-saving", app: app)
    }

    @MainActor
    func testNativeCrystalCardsBioDreamLightDarkAndBack() {
        let app = launchGuest(startupPromptTimeout: 45)
        for (choice, theme) in [("Tối", "dark"), ("Trắng", "light")] {
            deferStartupNotificationPrompt(app)
            openSettings(app, captureNavigationEvidence: false)
            deferStartupNotificationPrompt(app)
            openAppearance(app)
            deferStartupNotificationPrompt(app)
            tap(labelledToggle(choice, app: app), app: app)
            XCTAssertEqual(checked(labelledToggle(choice, app: app)), true)
            deferStartupNotificationPrompt(app)
            navigate("Tu tập", app: app, captureNavigationEvidence: false)
            deferStartupNotificationPrompt(app)
            for title in ["Quan Âm Linh Xăm", "Mộc Luân Chiêm Sát", "Nhịp Sinh Học", "Giải Mộng"] {
                guard crystalControl(crystalLink(title, app: app), phase: "card-" + theme + "-" + title, app: app) != nil else { return }
            }
            evidence("crystal-four-practice-cards-" + theme, app: app)
            guard let bio = crystalControl(crystalLink("Nhịp Sinh Học", app: app), phase: "bio-link-" + theme, app: app) else { return }
            bio.tap()
            XCTAssertTrue(app.staticTexts["NHỊP SINH HỌC"].firstMatch.waitForExistence(timeout: 20))
            guard crystalControl(app.textFields.matching(NSPredicate(format: "label == %@", "Ngày sinh (Dương lịch)")), phase: "bio-birth-field-" + theme, app: app) != nil else { return }
            let empty = app.staticTexts["Chọn ngày sinh để xem các chu kỳ của bạn."].firstMatch
            crystalReveal(empty, app: app)
            XCTAssertTrue(empty.exists && app.frame.contains(empty.frame))
            evidence("crystal-bio-empty-readonly-" + theme, app: app)
            crystalBack(until: crystalLink("Giải Mộng", app: app), phase: "bio-exit-" + theme, app: app)
            guard let dream = crystalControl(crystalLink("Giải Mộng", app: app), phase: "dream-link-" + theme, app: app) else { return }
            dream.tap()
            XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label ==[cd] %@", "Giải Mộng")).firstMatch.waitForExistence(timeout: 20))
            guard crystalControl(app.searchFields.matching(NSPredicate(format: "label == %@", "Tìm kiếm giấc mơ")), phase: "dream-search-" + theme, app: app) != nil else { return }
            XCTAssertFalse(app.keyboards.firstMatch.exists, "Read-only crystal QA must never type into the dream search")
            evidence("crystal-dream-list-readonly-" + theme, app: app)
            crystalBack(until: crystalLink("Quan Âm Linh Xăm", app: app), phase: "dream-exit-" + theme, app: app)
        }
    }
}

final class NativeSimulatorSnapshotTests: NativeGuestUITestCase {
    @MainActor
    func testRosaryManualAndAutomaticAudioProgress() {
        let app = launchGuest()
        navigate("Tu tập", app: app)
        openRosaryFromCatalog(app)

        let baseline = rosaryCount(app)
        tap(app.buttons["Niệm một hạt"].firstMatch, app: app)
        waitUntil("One manual tap must add exactly one bead") {
            app.staticTexts[String(baseline + 1)].firstMatch.exists
        }
        XCTAssertEqual(rosaryCount(app), baseline + 1)

        let expanded = app.buttons["Thu gọn"].firstMatch
        if !expanded.exists {
            tap(app.buttons["Tùy chọn"].firstMatch, app: app)
        }
        XCTAssertTrue(expanded.waitForExistence(timeout: 10), "Rosary settings must be expanded")
        tap(labelledToggle("Tự động gõ mõ", app: app), app: app)
        tap(app.buttons["Bắt đầu gõ mõ"].firstMatch, app: app)

        let pause = app.buttons["Tạm dừng"].firstMatch
        XCTAssertTrue(pause.waitForExistence(timeout: 30), "The native audio transport must start")
        waitUntil("Native playback must advance the bead counter", timeout: 20) {
            self.rosaryCount(app) >= baseline + 4
        }
        evidence("rosary-auto-playing", app: app)
        tap(pause, app: app)

        let resume = app.buttons["Tiếp tục"].firstMatch
        XCTAssertTrue(resume.waitForExistence(timeout: 12))
        let pausedCount = rosaryCount(app)
        let pauseDeadline = ProcessInfo.processInfo.systemUptime + 4
        // Hoàn tất từng lần đọc AX; không để deadline của waiter ngắt truy vấn đang chạy.
        while ProcessInfo.processInfo.systemUptime < pauseDeadline {
            XCTAssertEqual(rosaryCount(app), pausedCount, "Paused playback must not advance the bead counter")
            let remaining = pauseDeadline - ProcessInfo.processInfo.systemUptime
            if remaining > 0 {
                RunLoop.current.run(until: Date().addingTimeInterval(min(0.25, remaining)))
            }
        }
        XCTAssertEqual(rosaryCount(app), pausedCount, "The bead counter must remain paused after at least four seconds")

        tap(resume, app: app)
        waitUntil("Playback must advance again after resume", timeout: 20) {
            self.rosaryCount(app) >= pausedCount + 2
        }
        tap(app.buttons["Dừng nhịp"].firstMatch, app: app)
        XCTAssertTrue(app.buttons["Bắt đầu gõ mõ"].firstMatch.waitForExistence(timeout: 10))
    }

    @MainActor
    func testVegetarianMenuTabsAndRecipeRemainReachable() {
        let app = launchGuest()
        navigate("Tu tập", app: app)
        let title = "Lịch ăn chay đủ dinh dưỡng"
        let label = NSPredicate(format: "label BEGINSWITH[c] %@", title)
        let card = app.links.matching(label).firstMatch
        revealContentControl(card, app: app)
        card.tap()
        XCTAssertTrue(app.staticTexts[title].firstMatch.waitForExistence(timeout: 20), "The menu page must open")

        tap(labelledToggle("Lịch tuần & Đi chợ", app: app), app: app)
        let menu = labelledToggle("Menu món", app: app)
        tap(menu, app: app)
        XCTAssertTrue(insideViewport(menu, app: app))
        XCTAssertTrue(app.searchFields["Tìm tên món hoặc nguyên liệu"].firstMatch.waitForExistence(timeout: 15))
        evidence("vegetarian-menu-tabs", app: app)

        tap(labelledToggle("Hôm nay", app: app), app: app)
        let recipe = app.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "Xem")).firstMatch
        tap(recipe, app: app)
        XCTAssertTrue(app.staticTexts["Nguyên liệu"].firstMatch.waitForExistence(timeout: 15))
        evidence("vegetarian-offline-recipe", app: app)
    }
}

final class NativeTalkPlayerTests: NativeGuestUITestCase {
    @MainActor
    func testSameAlbumPlaybackRestoresDismissedMiniPlayer() {
        let app = launchGuest(retryBlankWebView: true)
        navigate("Pháp thoại", app: app)
        let album = "GẬY KIM CANG HÉT - TẬP 1"
        let search = app.searchFields["Tìm kiếm album..."].firstMatch
        tap(search, app: app)
        search.typeText(album + "\n")
        let playAlbum = app.buttons["Phát album " + album].firstMatch
        XCTAssertTrue(playAlbum.waitForExistence(timeout: 15))
        evidence("talk-mini-player-catalog", app: app)
        let expand = app.buttons["Mở rộng trình phát Pháp Thoại"].firstMatch
        let pause = app.buttons["Tạm dừng"].firstMatch

        func checkPlaying() {
            waitUntil("An explicit play command must show the floating player and its pause control", timeout: 25) {
                self.insideViewport(expand, app: app) && self.insideViewport(pause, app: app)
            }
        }

        func swipePlayerAway() {
            let start = expand.coordinate(withNormalizedOffset: CGVector(dx: 0.20, dy: 0.50))
            let end = start.withOffset(CGVector(dx: app.frame.width * 0.52, dy: 0))
            start.press(forDuration: 0.08, thenDragTo: end)
            waitUntil("Swiping the mini-player away must hide its controls") { !expand.exists }
        }

        tap(playAlbum, app: app)
        checkPlaying()
        let position = app.sliders["Vị trí phát"].firstMatch
        waitUntil("The offline native transport must actually advance", timeout: 30) {
            guard let value = position.value as? String else { return false }
            let numeric = value.replacingOccurrences(of: "%", with: "").replacingOccurrences(of: ",", with: ".")
            return (Double(numeric.trimmingCharacters(in: .whitespaces)) ?? 0) > 0
        }
        evidence("talk-mini-player-first-play", app: app)
        swipePlayerAway()
        tap(playAlbum, app: app)
        checkPlaying()
        evidence("talk-mini-player-same-album", app: app)
        swipePlayerAway()

        tap(app.buttons["Mở album " + album].firstMatch, app: app)
        let playAll = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Phát tất cả")).firstMatch
        XCTAssertTrue(playAll.waitForExistence(timeout: 15))
        evidence("talk-mini-player-album-detail", app: app)
        tap(playAll, app: app)
        checkPlaying()
        pause.tap()
        let resume = app.buttons["Phát"].firstMatch
        XCTAssertTrue(resume.waitForExistence(timeout: 15) && resume.isHittable)
        evidence("talk-mini-player-restored-and-paused", app: app)
    }
}


// Separate V3 content/reading QA; the existing 18-test native audit stays unchanged.
final class NativeDreamV3Tests: NativeGuestUITestCase {
    @MainActor
    private func dreamSearch(_ app: XCUIApplication) -> XCUIElement {
        let search = app.searchFields["Tìm kiếm giấc mơ"].firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 20), "The real dream search must be available")
        reveal(search, app: app)
        return search
    }

    @MainActor
    private func searchDream(_ query: String, app: XCUIApplication) {
        let clear = app.buttons["Xóa từ khóa"].firstMatch
        if clear.exists { tap(clear, app: app) }
        let search = dreamSearch(app)
        search.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        let keyboardReady = app.keyboards.firstMatch.waitForExistence(timeout: 10)
        if !keyboardReady { evidence("dream-v3-keyboard-not-ready", app: app) }
        XCTAssertTrue(keyboardReady, "The actual native keyboard must be ready before entering the dream query")
        guard keyboardReady else { return }
        search.typeText(query)
        // Giá trị AX có thể cập nhật sau khi bàn phím đã nhập xong vào WebKit.
        waitUntil("Native dream search must expose the complete typed query") { search.value as? String == query }
        XCTAssertEqual(search.value as? String, query, "Native typing must update the actual dream search")
        let doneLabels = NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray)
        let done = app.toolbars.buttons.matching(doneLabels).firstMatch
        XCTAssertTrue(done.waitForExistence(timeout: 5) && done.isHittable,
                      "The search keyboard must expose its native Done action")
        done.tap()
        waitUntil("Native Done must dismiss the search keyboard") { !app.keyboards.firstMatch.exists }
    }

    @MainActor
    private func openDream(_ title: String, shortContains: String, app: XCUIApplication) {
        let rowLabel = NSPredicate(format: "label BEGINSWITH[cd] %@ AND label CONTAINS[cd] %@", "Tham khảo " + title, shortContains)
        let row = app.descendants(matching: .any).matching(rowLabel).firstMatch
        tap(row, app: app)
        let larger = app.buttons["Tăng cỡ chữ bài giải mộng"].firstMatch
        XCTAssertTrue(larger.waitForExistence(timeout: 15), "Opening a dream must reveal its reading controls")
        XCTAssertFalse(app.searchFields["Tìm kiếm giấc mơ"].firstMatch.exists,
                       "Portrait detail must replace the list, not merely select a hidden article")
        evidence("dream-v3-opened-article-" + title, app: app)
    }

    @MainActor
    private func percentValue(_ element: XCUIElement) -> Int? {
        guard let snapshot = try? element.snapshot() else { return nil }
        let value = snapshot.value as? String
        if let value = value, value.hasSuffix("%"), let percent = Int(value.dropLast()) { return percent }
        let label = snapshot.label
        return label.hasSuffix("%") ? Int(label.dropLast()) : nil
    }

    @MainActor
    private func dreamPercentElement(_ app: XCUIApplication) -> XCUIElement? {
        // WKWebView may expose output as a named value or its visible percentage.
        // Keep both queries scoped; retain only the candidate that exposes a numeric value.
        let namedLabel = NSPredicate(format: "label == %@", "Cỡ chữ bài giải mộng hiện tại")
        let named = app.descendants(matching: .any).matching(namedLabel).firstMatch
        let controls = app.otherElements["Cỡ chữ"].firstMatch
        let visibleLabel = NSPredicate(format: "label MATCHES %@", "^(100|110|120|130|140|150|160)%$")
        let visible = controls.staticTexts.matching(visibleLabel).firstMatch
        var candidate: XCUIElement?
        waitUntil("Dream output must expose its real 100% reading size") {
            if self.percentValue(named) == 100 { candidate = named; return true }
            if self.percentValue(visible) == 100 { candidate = visible; return true }
            return false
        }
        if candidate == nil { evidence("dream-v3-percent-not-exposed", app: app) }
        return candidate
    }

    @MainActor
    private func changeDreamSize(to target: Int, percent: XCUIElement, app: XCUIApplication) {
        guard let current = percentValue(percent) else {
            evidence("dream-v3-percent-unreadable", app: app)
            XCTFail("The existing native percentage candidate must remain readable")
            return
        }
        guard target != current else { return }
        let step = target > current ? 10 : -10
        let label = step > 0 ? "Tăng cỡ chữ bài giải mộng" : "Giảm cỡ chữ bài giải mộng"
        let button = app.buttons[label].firstMatch
        for expected in stride(from: current + step, through: target, by: step) {
            reveal(button, app: app)
            XCTAssertTrue(button.isEnabled, "The next 10% reading step must be enabled")
            button.tap()
            waitUntil("One native font tap must reach \(expected)%") { self.percentValue(percent) == expected }
        }
    }

    @MainActor
    private func assertDreamFontGeometry(_ app: XCUIApplication) {
        let larger = app.buttons["Tăng cỡ chữ bài giải mộng"].firstMatch
        reveal(larger, app: app)
        let viewport = app.frame
        for label in ["Giảm cỡ chữ bài giải mộng", "Tăng cỡ chữ bài giải mộng"] {
            let button = app.buttons[label].firstMatch
            XCTAssertTrue(button.exists)
            let frame = button.frame
            XCTAssertGreaterThanOrEqual(frame.width, 44, "Dream font controls need a 44pt-wide target")
            XCTAssertGreaterThanOrEqual(frame.height, 44, "Dream font controls need a 44pt-high target")
            XCTAssertTrue(viewport.contains(frame), "Both font controls must remain inside the native viewport")
            if button.isEnabled { XCTAssertTrue(button.isHittable) }
        }
    }

    @MainActor
    private func dreamParagraphFrame(_ prefix: String, app: XCUIApplication) -> CGRect {
        // WebKit may expose adjacent paragraphs in one static-text label.
        let label = NSPredicate(format: "label CONTAINS %@", prefix)
        let paragraph = app.staticTexts.matching(label).firstMatch
        reveal(paragraph, app: app)
        let viewport = app.frame
        var previous: CGRect?
        var visibleFrame = CGRect.zero
        waitUntil("The actual V3 paragraph must have stable visible native text geometry") {
            guard let snapshot = try? paragraph.snapshot() else { return false }
            let frame = snapshot.frame
            guard frame.height > 0 && viewport.contains(frame) else { return false }
            let stable = previous == frame
            previous = frame
            visibleFrame = frame
            return stable
        }
        return visibleFrame
    }

    @MainActor
    private func backToDreamSearch(_ query: String, app: XCUIApplication) {
        tap(app.buttons["Quay lại Tu Tập"].firstMatch, app: app)
        let search = app.searchFields["Tìm kiếm giấc mơ"].firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 15), "Back from portrait detail must restore dream search")
        XCTAssertEqual(search.value as? String, query, "Back must preserve the user's actual search query")
    }

    @MainActor
    func testDreamV3SearchReadingSizeRotationAndBack() {
        let app = launchGuest()
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/giai-mong")!, app: app)
        searchDream("cho can", app: app)
        openDream("Mơ thấy chó", shortContains: "vết cắn nhắc mâu thuẫn", app: app)
        guard let percent = dreamPercentElement(app) else { return }
        let smaller = app.buttons["Giảm cỡ chữ bài giải mộng"].firstMatch
        let larger = app.buttons["Tăng cỡ chữ bài giải mộng"].firstMatch
        XCTAssertFalse(smaller.isEnabled, "Dream reading starts at its 100% lower bound")
        assertDreamFontGeometry(app)
        let dogOverview = "Theo dân gian, chó quen vẫy đuôi báo tình thân thuận; cắn tay cảnh báo trở ngại hợp tác."
        let portraitWidth = app.frame.width
        let baseline = dreamParagraphFrame(dogOverview, app: app)
        evidence("dream-v3-dog-100-portrait", app: app)

        changeDreamSize(to: 160, percent: percent, app: app)
        XCTAssertFalse(larger.isEnabled, "A+ must stop at 160%")
        assertDreamFontGeometry(app)
        let enlarged = dreamParagraphFrame(dogOverview, app: app)
        XCTAssertEqual(app.frame.width, portraitWidth, accuracy: 1)
        XCTAssertGreaterThan(enlarged.height, baseline.height + 1,
                             "The paragraph must actually grow; the percentage alone is insufficient")
        evidence("dream-v3-dog-160-portrait", app: app)

        rotate(.landscapeLeft, app: app)
        waitUntil("Rotation must retain the selected dream's 160% reading size") { self.percentValue(percent) == 160 }
        assertDreamFontGeometry(app)
        _ = dreamParagraphFrame(dogOverview, app: app)
        evidence("dream-v3-dog-160-landscape", app: app)
        rotate(.portrait, app: app)
        waitUntil("Returning to portrait must retain the 160% article") { self.percentValue(percent) == 160 }
        changeDreamSize(to: 100, percent: percent, app: app)
        XCTAssertFalse(smaller.isEnabled, "A− must stop at 100%")
        assertDreamFontGeometry(app)
        let restored = dreamParagraphFrame(dogOverview, app: app)
        XCTAssertEqual(app.frame.width, portraitWidth, accuracy: 1)
        XCTAssertEqual(restored.height, baseline.height, accuracy: 2,
                       "Returning to 100% must restore the same paragraph's rendered size")
        let geometry = XCTAttachment(string: "100%: \(baseline); 160%: \(enlarged); restored100%: \(restored); portraitWidth: \(portraitWidth)")
        geometry.name = "dream-v3-native-font-geometry"
        geometry.lifetime = .keepAlways
        add(geometry)
        _ = dreamParagraphFrame("Theo lối giải dân gian, vết cắn ở tay cảnh báo công việc bị ngăn trở", app: app)
        _ = dreamParagraphFrame("Lời khuyên: Nếu thường nhận làm thay vì ngại mất lòng", app: app)
        backToDreamSearch("cho can", app: app)

        searchDream("ran can", app: app)
        openDream("Mơ bị rắn cắn", shortContains: "được cứu báo có người trợ giúp", app: app)
        _ = dreamParagraphFrame("Theo lối giải dân gian, cảnh này nhắc trở ngại ở việc làm và tiền bạc.", app: app)
        _ = dreamParagraphFrame("Lời khuyên: Nếu đang góp vốn hoặc nhận việc chung", app: app)
        evidence("dream-v3-snake-specific-advice", app: app)
        backToDreamSearch("ran can", app: app)

        searchDream("nguoi mat", app: app)
        openDream("Mơ thấy người thân đã mất", shortContains: "Người thân về thăm khỏe vui", app: app)
        _ = dreamParagraphFrame("Điềm báo theo dân gian: người thân trở về khỏe mạnh", app: app)
        _ = dreamParagraphFrame("Lời khuyên: nếu cảnh mơ là một bữa cơm hay việc nhà quen thuộc", app: app)
        let chapterSixLabel = NSPredicate(format: "label CONTAINS[cd] %@ AND label CONTAINS[cd] %@", "Phẩm 6", "Như Lai Tán Thán")
        let chapterSix = app.staticTexts.matching(chapterSixLabel).firstMatch
        reveal(chapterSix, app: app)
        XCTAssertTrue(chapterSix.exists)
        _ = dreamParagraphFrame("Trong đoạn nói với Bồ Tát Phổ Quảng, kinh có nhắc đến chuyện nằm mộng", app: app)
        let chapterSevenLabel = NSPredicate(format: "label CONTAINS[cd] %@ AND label CONTAINS[cd] %@", "Phẩm 7", "Lợi Ích Kẻ Còn Người Mất")
        let chapterSeven = app.staticTexts.matching(chapterSevenLabel).firstMatch
        reveal(chapterSeven, app: app)
        XCTAssertTrue(chapterSeven.exists)
        _ = dreamParagraphFrame("Phẩm kinh này khuyên thân quyến vì người mới mất mà siêng tạo phước lành", app: app)
        evidence("dream-v3-deceased-scripture-six-seven", app: app)
        backToDreamSearch("nguoi mat", app: app)
        tap(app.buttons["Quay lại Tu Tập"].firstMatch, app: app)
        let reflection = app.buttons["Quán chiếu việc thiện ác trong ngày"].firstMatch
        reveal(reflection, app: app)
        XCTAssertTrue(reflection.exists, "Back from dream search must return to the actual practice tools")
    }
}

// Kiểm tra riêng UI-14, giữ nguyên từng byte của 18 ca audit hiện có.
final class NativeBiorhythmTests: NativeGuestUITestCase {
    @MainActor
    private func biorhythmBack(_ app: XCUIApplication) -> XCUIElement {
        let labels = NSPredicate(format: "label IN %@", ["Quay lại", "Quay lại Tu Tập", "Quay lại Trang chủ"] as NSArray)
        let buttons = app.buttons.matching(labels)
        waitUntil("Biorhythm must expose exactly one route Back button") { buttons.count == 1 }
        return buttons.firstMatch
    }

    @MainActor
    private func assertBiorhythmTarget(_ element: XCUIElement, app: XCUIApplication) {
        reveal(element, app: app)
        XCTAssertTrue(element.isHittable, "The actual native control must be reachable")
        let frame = element.frame
        XCTAssertGreaterThanOrEqual(frame.width, 44, "Biorhythm controls need a 44pt-wide target")
        XCTAssertGreaterThanOrEqual(frame.height, 44, "Biorhythm controls need a 44pt-high target")
        XCTAssertTrue(app.frame.contains(frame), "The control must stay inside the native viewport")
    }

    @MainActor
    private func biorhythmTextFrame(_ prefix: String, app: XCUIApplication) -> CGRect {
        let text = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", prefix)).firstMatch
        reveal(text, app: app)
        var previous: CGRect?
        var result = CGRect.zero
        waitUntil("Biorhythm text must have stable, visible native geometry") {
            guard let snapshot = try? text.snapshot() else { return false }
            let frame = snapshot.frame
            guard frame.width > 0 && frame.height > 0 && app.frame.contains(frame) else { return false }
            let stable = previous == frame
            previous = frame
            result = frame
            return stable
        }
        return result
    }

    @MainActor
    private func biorhythmChart(_ app: XCUIApplication) -> XCUIElement {
        let label = NSPredicate(format: "label BEGINSWITH %@", "Biểu đồ sóng 31 ngày · ")
        return app.descendants(matching: .any).matching(label).firstMatch
    }

    @MainActor
    private func captureBiorhythmChart(_ orientation: String, app: XCUIApplication) {
        let heading = app.staticTexts["Biểu đồ sóng 31 ngày"].firstMatch
        reveal(heading, app: app)
        let chart = biorhythmChart(app)
        XCTAssertTrue(chart.waitForExistence(timeout: 15), "A selected birth date must produce the real labelled chart")
        var contentViewport = app.frame
        let navigation = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Điều hướng nhanh")).firstMatch
        if navigation.exists && navigation.frame.minY > contentViewport.midY {
            contentViewport.size.height = navigation.frame.minY - contentViewport.minY
        }
        // SVG có thể cao hơn vùng đọc khi xoay ngang. Kiểm tra không tràn ngang
        // và phần biểu đồ còn chạm được phía trên thanh điều hướng;
        // nội dung dài vẫn được phép cuộn dọc.
        var visible = CGRect.zero
        var scrollFrames: [String] = []
        defer {
            if !scrollFrames.isEmpty {
                let trace = XCTAttachment(string: scrollFrames.joined(separator: "\n"))
                trace.name = "biorhythm-chart-scroll-" + orientation
                trace.lifetime = .keepAlways
                add(trace)
            }
        }
        for attempt in 0..<6 {
            let frame = chart.frame
            visible = frame.intersection(contentViewport)
            if !visible.isNull && visible.height >= 44 && chart.isHittable { break }
            let appFrame = app.frame
            let content = contentViewport.intersection(appFrame).intersection(app.webViews.firstMatch.frame)
            guard !content.isNull && content.width > 0 && content.height > 0 else {
                XCTFail("The chart scroll needs a visible WebView intersection")
                break
            }
            let safe = content.insetBy(dx: min(44, content.width / 4), dy: min(44, content.height / 4))
            let upper = CGPoint(x: safe.midX, y: safe.minY + safe.height * 0.2)
            let lower = CGPoint(x: safe.midX, y: safe.minY + safe.height * 0.8)
            let up = frame.width <= 0 || frame.midY >= contentViewport.midY
            let from = up ? lower : upper
            let to = up ? upper : lower
            scrollFrames.append("attempt=\(attempt); chart=\(frame); viewport=\(contentViewport); safe=\(safe); up=\(up); from=\(from); to=\(to)")
            let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
            origin.withOffset(CGVector(dx: from.x - appFrame.minX, dy: from.y - appFrame.minY))
                .press(forDuration: 0.1, thenDragTo: origin.withOffset(CGVector(dx: to.x - appFrame.minX, dy: to.y - appFrame.minY)))
        }
        let frame = chart.frame
        XCTAssertGreaterThan(frame.width, 44)
        XCTAssertGreaterThan(frame.height, 44)
        XCTAssertGreaterThanOrEqual(frame.minX, app.frame.minX)
        XCTAssertLessThanOrEqual(frame.maxX, app.frame.maxX)
        XCTAssertFalse(visible.isNull)
        XCTAssertGreaterThanOrEqual(visible.height, 44, "The plot must remain reachable above the native footer")
        XCTAssertTrue(chart.isHittable)
        evidence("biorhythm-chart-" + orientation, app: app)
        let hint = biorhythmTextFrame("Chạm vào biểu đồ để chọn ngày.", app: app)
        let geometry = XCTAttachment(string: "orientation=\(orientation); chart=\(frame); visibleChart=\(visible); hintText=\(hint); viewport=\(app.frame). AX bounds verify layout only, not CSS font size or font family.")
        geometry.name = "biorhythm-chart-native-geometry-" + orientation
        geometry.lifetime = .keepAlways
        add(geometry)
    }

    @MainActor
    private func captureBiorhythmGuide(_ orientation: String, app: XCUIApplication) {
        let guide = app.buttons["Hướng dẫn"].firstMatch
        assertBiorhythmTarget(guide, app: app)
        guide.tap()
        let title = app.staticTexts["Hướng dẫn · NHỊP SINH HỌC"].firstMatch
        XCTAssertTrue(title.waitForExistence(timeout: 15))
        let dialogLabel = NSPredicate(format: "label BEGINSWITH %@ AND (label ENDSWITH %@ OR label ENDSWITH %@)", "Hướng dẫn · NHỊP SINH HỌC", "hộp thoại web", "web dialog")
        let dialog = app.otherElements.matching(dialogLabel).firstMatch
        XCTAssertTrue(dialog.waitForExistence(timeout: 10), "The real guide must expose a native dialog boundary")
        XCTAssertTrue(app.frame.contains(dialog.frame), "The guide must fit the native viewport after rotation")
        let close = dialog.buttons["Đóng"].firstMatch
        assertBiorhythmTarget(close, app: app)
        let text = biorhythmTextFrame("Nhập họ tên nếu muốn và chọn ngày sinh Dương lịch.", app: app)
        XCTAssertTrue(dialog.frame.contains(text), "The guide body text must remain within its actual dialog")
        XCTAssertTrue(dialog.frame.contains(close.frame), "The guide close target must remain within its dialog")
        evidence("biorhythm-guide-" + orientation, app: app)
        let geometry = XCTAttachment(string: "orientation=\(orientation); dialog=\(dialog.frame); guideText=\(text); close=\(close.frame); viewport=\(app.frame). Text bounds are not a font-size measurement.")
        geometry.name = "biorhythm-guide-native-geometry-" + orientation
        geometry.lifetime = .keepAlways
        add(geometry)
        assertBiorhythmTarget(close, app: app)
        close.tap()
        waitUntil("Closing the guide must restore the biorhythm screen") { !dialog.exists }
        assertBiorhythmTarget(biorhythmBack(app), app: app)
    }

    @MainActor
    func testBiorhythmBirthEntryResultsGuideRotationAndSingleBack() {
        let app = launchGuest()
        let route = URL(string: "vn.quangtu.tutam:///tu-tap/nhip-sinh-hoc")!
        openNativeLink(route, app: app)
        let birth = app.textFields["Ngày sinh (Dương lịch)"].firstMatch
        XCTAssertTrue(birth.waitForExistence(timeout: 20), "The deep link must open the actual biorhythm birth-date field")
        waitUntil("The local guest profile must finish loading") { birth.isEnabled }
        let initialBirthValue = birth.value as? String ?? ""
        XCTAssertTrue(initialBirthValue.isEmpty || initialBirthValue == "dd/mm/yyyy",
                      "This dedicated fresh CI guest must start without a seeded profile")
        assertBiorhythmTarget(birth, app: app)
        birth.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 5))
        birth.typeText("15081992")
        waitUntil("The native birth field must expose the complete formatted date") { birth.value as? String == "15/08/1992" }
        XCTAssertEqual(birth.value as? String, "15/08/1992", "Numeric native typing must use the production dd/mm/yyyy formatter")
        let doneLabels = NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray)
        let done = app.toolbars.buttons.matching(doneLabels).firstMatch
        XCTAssertTrue(done.waitForExistence(timeout: 5) && done.isHittable, "The real numeric keyboard must expose native Done")
        done.tap()
        waitUntil("Native Done must dismiss the keyboard") { !app.keyboards.firstMatch.exists }
        XCTAssertTrue(app.staticTexts["Đã lưu hồ sơ"].firstMatch.waitForExistence(timeout: 15), "The UI must commit the profile through its existing local storage owner")
        let average = app.staticTexts["Trung bình"].firstMatch
        reveal(average, app: app)
        let percentages = app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "^[0-9]{1,3}%$"))
        XCTAssertGreaterThanOrEqual(percentages.count, 4, "Birth entry must populate the average and three composite values")
        for element in percentages.allElementsBoundByIndex {
            guard let value = Int(element.label.dropLast()) else { XCTFail("A populated result must expose a numeric percentage"); return }
            XCTAssertTrue((0...100).contains(value), "Only the model's displayed 0–100 range is asserted, not scientific validity")
        }
        for name in ["Thể chất", "Tình cảm", "Trí tuệ"] {
            let metric = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch
            reveal(metric, app: app)
            XCTAssertTrue(metric.exists, "The three actual cycle labels must be populated")
        }
        let chart = biorhythmChart(app)
        XCTAssertTrue(chart.waitForExistence(timeout: 15))
        let todayLabel = chart.label
        let next = app.buttons["Ngày sau"].firstMatch
        let previous = app.buttons["Ngày trước"].firstMatch
        let today = app.buttons["Về hôm nay"].firstMatch
        for control in [previous, today, next] { assertBiorhythmTarget(control, app: app) }
        next.tap()
        waitUntil("A native next-day tap must update the chart's selected date") { chart.label != todayLabel }
        previous.tap()
        waitUntil("Previous day must restore the original selected date") { chart.label == todayLabel }
        next.tap()
        waitUntil("The next-day control must remain reusable") { chart.label != todayLabel }
        today.tap()
        waitUntil("Back to today must restore the chart's original date") { chart.label == todayLabel }
        for (orientation, name) in [(UIDeviceOrientation.portrait, "portrait"), (.landscapeLeft, "landscape")] {
            rotate(orientation, app: app)
            assertBiorhythmTarget(biorhythmBack(app), app: app)
            captureBiorhythmChart(name, app: app)
            captureBiorhythmGuide(name, app: app)
        }
        rotate(.portrait, app: app)
        tap(biorhythmBack(app), app: app)
        let practice = app.buttons["Quán chiếu việc thiện ác trong ngày"].firstMatch
        reveal(practice, app: app)
        XCTAssertTrue(practice.exists, "The single Back must return to the real practice tools")
        openNativeLink(route, app: app)
        XCTAssertTrue(birth.waitForExistence(timeout: 15))
        waitUntil("Reopening through the actual route must restore the locally saved birth date") { birth.value as? String == "15/08/1992" }
        XCTAssertTrue(biorhythmChart(app).waitForExistence(timeout: 15), "The saved guest birth date must restore chart data")
        evidence("biorhythm-profile-restored-portrait", app: app)
    }
}


// Separate Photos/share QA; the original 18-test audit and existing helpers remain unchanged.
// Cần runner Simulator mới với quyền thêm ảnh của Tu tập chưa được trả lời, Photos mở được
// không cần đăng nhập, và Vision có sẵn. Không pregrant/reset TCC, không giả định thư viện rỗng.
// Nhãn hệ thống dưới đây là candidate VI/EN, chưa phải selector đã xác minh trên Simulator.
// Mọi nhãn mơ hồ/không hỗ trợ đều phải FAIL kèm AX/PNG; không dùng phần tử đầu tiên để đoán.
final class NativeQuoteShareTests: NativeGuestUITestCase {
    private let saveLabels = ["Save Image", "Lưu hình ảnh", "Lưu ảnh"]
    private let cancelLabels = ["Cancel", "Hủy", "Close", "Đóng"]
    private let libraryLabels = ["Library", "Thư viện", "Photos", "Ảnh"]
    private let emptyLabels = ["No Photos or Videos", "No Photos", "Không có ảnh hoặc video", "Không có ảnh hay video", "Không có ảnh"]
    private var continuedPhotosWelcome = false
    private var verifiedPhotosWelcomeAbsent = false
    private var declinedPhotosNotifications = false
    private var previousPhotosDenyState: String?
    private var photosDenyReadinessTrace: [[String: Any]] = []
    private var capturedPhotosReadinessDiagnostic = false
    private var lastImageOCR = "Chưa đến bước OCR ảnh mới trong Photos"

    override func tearDown() async throws {
        await MainActor.run {
            note("share-photos-last-ocr", lastImageOCR)
            evidence("share-photos-final", app: XCUIApplication(bundleIdentifier: "com.apple.mobileslideshow"))
        }
        try await super.tearDown()
    }

    private struct PhotosBaseline {
        let keys: Set<String>
        let emptyState: String?
    }

    private func normalized(_ value: String) -> String {
        value.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: Locale(identifier: "en_US_POSIX"))
            .replacingOccurrences(of: "đ", with: "d")
            .components(separatedBy: CharacterSet.alphanumerics.inverted)
            .filter { !$0.isEmpty }.joined(separator: " ")
    }

    @MainActor
    private func note(_ name: String, _ text: String) {
        let attachment = XCTAttachment(string: text)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    @MainActor
    private func visibleButtons(_ owner: XCUIApplication, labels: [String]) -> [XCUIElement] {
        owner.buttons.matching(NSPredicate(format: "label IN %@", labels as NSArray)).allElementsBoundByIndex.filter {
            $0.exists && $0.isEnabled && self.insideViewport($0, app: owner)
        }
    }

    @MainActor
    private func oneButton(_ owner: XCUIApplication, labels: [String], phase: String) -> XCUIElement? {
        evidence(phase, app: owner)
        let candidates = visibleButtons(owner, labels: labels)
        note(phase + "-candidates", candidates.map { "label=\($0.label) frame=\($0.frame)" }.joined(separator: "\n"))
        XCTAssertEqual(candidates.count, 1, "\(phase): cần đúng một nút native/app có nhãn candidate; xem AX trước thao tác")
        return candidates.count == 1 ? candidates[0] : nil
    }

    @MainActor
    private func shareControl(_ app: XCUIApplication) -> XCUIElement? {
        // Nhãn app có thể ghép emoji span với chữ; không lẫn nút Lưu ảnh của Files.
        let candidates = app.buttons.matching(NSPredicate(format: "label IN %@",
            ["Chia sẻ", "📤 Chia sẻ", "Share", "📤 Share"] as NSArray)).allElementsBoundByIndex
            .filter { $0.exists && $0.isEnabled }
        XCTAssertEqual(candidates.count, 1, "Modal quote phải có đúng một nút Chia sẻ của app")
        guard candidates.count == 1 else { evidence("share-app-control-ambiguous", app: app); return nil }
        let control = candidates[0]
        reveal(control, app: app)
        evidence("share-app-control", app: app)
        XCTAssertTrue(insideViewport(control, app: app), "Chỉ chạm Chia sẻ sau khi nút thật đã nằm trong viewport")
        return insideViewport(control, app: app) ? control : nil
    }

    @MainActor
    private func nativeShareSheet(_ app: XCUIApplication) -> (sheet: XCUIElement, owner: XCUIElement)? {
        guard app.state == .runningForeground, app.alerts.count == 0,
              XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.count == 0 else { return nil }
        let predicate = NSPredicate(format: "identifier == %@", "ActivityListView")
        let sheets = app.descendants(matching: .other).matching(predicate).allElementsBoundByIndex
        guard sheets.count == 1, app.webViews.descendants(matching: .other).matching(predicate).count == 0,
              let snapshot = try? sheets[0].snapshot(), snapshot.elementType == .other,
              snapshot.identifier == "ActivityListView", snapshot.frame.width > 0, snapshot.frame.height > 0,
              app.frame.contains(snapshot.frame) else { return nil }
        let owners = sheets[0].descendants(matching: .other)
            .matching(NSPredicate(format: "identifier == %@", "ShareSheet.RemoteContainerView")).allElementsBoundByIndex
        guard owners.count == 1, let owner = try? owners[0].snapshot(), owner.elementType == .other,
              owner.identifier == "ShareSheet.RemoteContainerView", owner.frame.width > 0, owner.frame.height > 0,
              snapshot.frame.contains(owner.frame), app.frame.contains(owner.frame) else { return nil }
        return (sheets[0], owners[0])
    }

    @MainActor
    private func nativeShareSaveActions(_ app: XCUIApplication) -> [XCUIElement] {
        guard let native = nativeShareSheet(app) else { return [] }
        let cells = native.owner.cells.matching(NSPredicate(format: "identifier == %@ AND label IN %@",
            "actionGroupCell", saveLabels as NSArray)).allElementsBoundByIndex
        guard cells.count == 1, let snapshot = try? cells[0].snapshot(), snapshot.elementType == .cell,
              snapshot.identifier == "actionGroupCell", saveLabels.contains(snapshot.label),
              snapshot.frame.width >= 44, snapshot.frame.height >= 44 else { return [] }
        // Remote-container snapshot có thể dùng tọa độ local; vùng chạm dùng hai live frame toàn màn hình.
        let viewport = app.frame
        let sheetFrame = native.sheet.frame
        let firstFrame = cells[0].frame
        let liveFrame = cells[0].frame
        guard firstFrame.width >= 44, firstFrame.height >= 44, liveFrame.width >= 44, liveFrame.height >= 44,
              sheetFrame.contains(firstFrame), sheetFrame.contains(liveFrame),
              viewport.contains(firstFrame), viewport.contains(liveFrame),
              cells[0].exists, cells[0].isEnabled, cells[0].isHittable,
              closePhotoFrames(firstFrame, liveFrame) else { return [] }
        return cells
    }

    @MainActor
    private func nativeAction(_ app: XCUIApplication, labels: [String], phase: String) -> XCUIElement? {
        let webCandidates = app.webViews.buttons.matching(NSPredicate(format: "label IN %@", labels as NSArray))
            .allElementsBoundByIndex.filter { $0.exists && $0.isHittable && $0.isEnabled }
        XCTAssertTrue(webCandidates.isEmpty, "\(phase): candidate phải thuộc share sheet native, không phải nút web phía sau")
        guard webCandidates.isEmpty else { evidence(phase + "-unexpected-web-action", app: app); return nil }
        evidence(phase, app: app)
        let candidates = labels == saveLabels ? nativeShareSaveActions(app) : []
        if candidates.count != 1 { observeNativeShareGuardFailure(app, phase: phase) }
        note(phase + "-candidates", candidates.map { "role=\($0.elementType) identifier=\($0.identifier) label=\($0.label) frame=\($0.frame)" }.joined(separator: "\n"))
        XCTAssertEqual(candidates.count, 1, "\(phase): cần đúng một Cell Save Image native có id/nhãn/khung và hit point đã xác minh")
        return candidates.count == 1 ? candidates[0] : nil
    }

    @MainActor
    private func shareSheetReady(_ app: XCUIApplication) -> Bool {
        // Chỉ hai query presence trong waiter 15s; nativeAction vẫn xác minh đầy đủ trước thao tác.
        let sheets = app.descendants(matching: .other)
            .matching(NSPredicate(format: "identifier == %@", "ActivityListView")).allElementsBoundByIndex
        // Chỉ ghi số đã có; không thêm query AX hoặc bằng chứng chặn vào waiter.
        NSLog("%@", "[TuTapShareReadiness] uptime=\(ProcessInfo.processInfo.systemUptime) sheetCount=\(sheets.count) saveCellCount=notQueried")
        guard sheets.count == 1 else { return false }
        let saveCellCount = sheets[0].cells.matching(NSPredicate(format: "identifier == %@ AND label IN %@",
            "actionGroupCell", saveLabels as NSArray)).allElementsBoundByIndex.count
        NSLog("%@", "[TuTapShareReadiness] uptime=\(ProcessInfo.processInfo.systemUptime) sheetCount=\(sheets.count) saveCellCount=\(saveCellCount)")
        return saveCellCount == 1
    }

    @MainActor
    private func nativeShareSheetGone(_ app: XCUIApplication) -> Bool {
        app.state == .runningForeground && app.descendants(matching: .other)
            .matching(NSPredicate(format: "identifier IN %@", ["ActivityListView", "ShareSheet.RemoteContainerView"] as NSArray)).count == 0
    }

    @MainActor
    private func nativeShareGuardValues(_ element: XCUIElement, viewport: CGRect) -> [String: Any] {
        guard element.exists else { return ["exists": false] }
        var values: [String: Any] = ["exists": true]
        do {
            let snapshot = try element.snapshot()
            values["snapshotRole"] = String(describing: snapshot.elementType)
            values["snapshotIdentifier"] = snapshot.identifier
            values["snapshotLabel"] = snapshot.label
            values["snapshotFrameXYWH"] = [Double(snapshot.frame.minX), Double(snapshot.frame.minY), Double(snapshot.frame.width), Double(snapshot.frame.height)]
            values["viewportContainsSnapshotFrame"] = viewport.contains(snapshot.frame)
        } catch {
            values["snapshotError"] = String(describing: error)
            return values
        }
        let frame = element.frame
        values["enabled"] = element.isEnabled
        values["isHittable"] = element.isHittable
        values["frameXYWH"] = [Double(frame.minX), Double(frame.minY), Double(frame.width), Double(frame.height)]
        values["viewportContainsLiveFrame"] = viewport.contains(frame)
        return values
    }

    @MainActor
    private func observeNativeShareGuardFailure(_ app: XCUIApplication, phase: String) {
        // Chỉ chạy sau strict action guard thất bại, không nằm trong predicate polling.
        let viewport = app.frame
        var values: [String: Any] = ["uptime": ProcessInfo.processInfo.systemUptime,
            "appState": app.state.rawValue, "appAlertCount": app.alerts.count,
            "systemAlertCount": XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.count,
            "viewportXYWH": [Double(viewport.minX), Double(viewport.minY), Double(viewport.width), Double(viewport.height)]]
        let sheetPredicate = NSPredicate(format: "identifier == %@", "ActivityListView")
        let sheets = app.descendants(matching: .other).matching(sheetPredicate).allElementsBoundByIndex
        values["sheetRawCount"] = sheets.count
        values["webSheetRawCount"] = app.webViews.descendants(matching: .other).matching(sheetPredicate).count
        if sheets.count == 1 {
            values["sheet"] = nativeShareGuardValues(sheets[0], viewport: viewport)
            let owners = sheets[0].descendants(matching: .other)
                .matching(NSPredicate(format: "identifier == %@", "ShareSheet.RemoteContainerView")).allElementsBoundByIndex
            values["ownerRawCount"] = owners.count
            if owners.count == 1 {
                values["owner"] = nativeShareGuardValues(owners[0], viewport: viewport)
                values["sheetContainsOwnerLiveFrame"] = sheets[0].frame.contains(owners[0].frame)
                let cells = owners[0].cells.matching(NSPredicate(format: "identifier == %@ AND label IN %@",
                    "actionGroupCell", saveLabels as NSArray)).allElementsBoundByIndex
                values["saveCellRawCount"] = cells.count
                if cells.count == 1 {
                    values["saveCell"] = nativeShareGuardValues(cells[0], viewport: viewport)
                    values["sheetContainsCellLiveFrame"] = sheets[0].frame.contains(cells[0].frame)
                }
            }
        }
        let regions = app.descendants(matching: .other)
            .matching(NSPredicate(format: "identifier == %@", "PopoverDismissRegion")).allElementsBoundByIndex
        let popovers = app.descendants(matching: .popover).allElementsBoundByIndex
        values["dismissRegionRawCount"] = regions.count
        values["popoverRawCount"] = popovers.count
        if regions.count == 1 { values["dismissRegion"] = nativeShareGuardValues(regions[0], viewport: viewport) }
        if popovers.count == 1 { values["popover"] = nativeShareGuardValues(popovers[0], viewport: viewport) }
        if let data = try? JSONSerialization.data(withJSONObject: values, options: [.sortedKeys]),
           let text = String(data: data, encoding: .utf8) { note(phase + "-guard-values", text) }
        else { note(phase + "-guard-values", String(describing: values)) }
        evidence(phase + "-guard-failure", app: app)
    }

    @MainActor
    private func dismissNativeShare(_ app: XCUIApplication, phase: String) -> Bool {
        evidence(phase + "-before-native-popover-dismiss", app: app)
        guard let native = nativeShareSheet(app) else {
            observeNativeShareGuardFailure(app, phase: phase)
            XCTFail("Thiếu share owner native đã xác minh trước một lần Cancel")
            return false
        }
        let predicate = NSPredicate(format: "identifier == %@", "PopoverDismissRegion")
        let regions = app.descendants(matching: .other).matching(predicate).allElementsBoundByIndex
        let popovers = app.descendants(matching: .popover).allElementsBoundByIndex
        if regions.count != 1 || popovers.count != 1 { observeNativeShareGuardFailure(app, phase: phase) }
        XCTAssertEqual(regions.count, 1, "Cần đúng một native PopoverDismissRegion đã quan sát")
        XCTAssertEqual(popovers.count, 1, "Chỉ Cancel presentation Popover đã quan sát; không đoán fallback")
        guard regions.count == 1, popovers.count == 1,
              app.webViews.descendants(matching: .other).matching(predicate).count == 0,
              let region = try? regions[0].snapshot(), let regionAgain = try? regions[0].snapshot(),
              region.elementType == .other, regionAgain.elementType == .other,
              region.identifier == "PopoverDismissRegion", regionAgain.identifier == "PopoverDismissRegion",
              let popover = try? popovers[0].snapshot(), let popoverAgain = try? popovers[0].snapshot(),
              popover.elementType == .popover, popoverAgain.elementType == .popover,
              popovers[0].descendants(matching: .other)
                .matching(NSPredicate(format: "identifier == %@", "ActivityListView")).count == 1 else {
            observeNativeShareGuardFailure(app, phase: phase)
            XCTFail("Không xác minh được region native và Popover cùng sở hữu ActivityListView")
            return false
        }
        let viewport = app.frame
        let regionFrame = regions[0].frame
        let popoverFrame = popovers[0].frame
        // Chọn giữa phần region phía trên popover, không chọn nút Đóng của web bên dưới.
        let above = CGRect(x: regionFrame.minX, y: regionFrame.minY, width: regionFrame.width,
            height: max(0, popoverFrame.minY - regionFrame.minY)).intersection(viewport.insetBy(dx: 24, dy: 44))
        let point = CGPoint(x: above.midX, y: above.midY)
        guard !above.isNull, above.width >= 44, above.height >= 44,
              closePhotoFrames(region.frame, regionAgain.frame), closePhotoFrames(regionAgain.frame, regionFrame),
              closePhotoFrames(popover.frame, popoverAgain.frame), closePhotoFrames(popoverAgain.frame, popoverFrame),
              closePhotoFrames(viewport, app.frame), viewport.contains(regionFrame), viewport.contains(popoverFrame),
              regionFrame.contains(native.sheet.frame),
              regions[0].isEnabled, insideViewport(regions[0], app: app),
              regionFrame.contains(point), region.frame.contains(point), regionAgain.frame.contains(point),
              viewport.insetBy(dx: 24, dy: 44).contains(point),
              !popoverFrame.contains(point), !popover.frame.contains(point), !popoverAgain.frame.contains(point),
              !native.sheet.frame.contains(point), app.state == .runningForeground else {
            observeNativeShareGuardFailure(app, phase: phase)
            note(phase + "-rejected-point", "region=\(regionFrame) popover=\(popoverFrame) viewport=\(viewport) above=\(above) point=\(point)")
            XCTFail("Cancel cần region native enabled/hittable, khung ổn định và điểm ở ngoài Popover, trong region/viewport")
            return false
        }
        note(phase + "-native-popover-dismiss", "region=\(regionFrame) popover=\(popoverFrame) viewport=\(viewport) point=\(point) tapCount=1")
        regions[0].coordinate(withNormalizedOffset: .zero)
            .withOffset(CGVector(dx: point.x - regionFrame.minX, dy: point.y - regionFrame.minY)).tap()
        // Chỉ xác nhận đã gửi một tap; sheetGone, Share enabled và mở lại thật vẫn phải PASS.
        return true
    }

    @MainActor
    private func dismissPhotosNotificationsIfPresent(_ photos: XCUIApplication, phase: String) -> Bool {
        let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let candidates: [(owner: String, alert: XCUIElement)] =
            system.alerts.allElementsBoundByIndex.map { (owner: "springboard", alert: $0) } +
            photos.alerts.allElementsBoundByIndex.map { (owner: "photos", alert: $0) }
        let expected = "photos would like to send you notifications"
        let matches = candidates.filter { candidate in
            normalized(candidate.alert.label) == expected ||
                candidate.alert.staticTexts.allElementsBoundByIndex.contains { normalized($0.label) == expected }
        }
        guard !matches.isEmpty else {
            previousPhotosDenyState = nil
            if !declinedPhotosNotifications {
                photosDenyReadinessTrace.append(["uptime": ProcessInfo.processInfo.systemUptime, "matchedAlerts": 0])
            }
            return false
        }
        guard !declinedPhotosNotifications else { return true }
        let systemMatches = matches.filter { $0.owner == "springboard" }
        let photosMatches = matches.filter { $0.owner == "photos" }
        let frames = Set(matches.map { String(describing: $0.alert.frame) })
        XCTAssertTrue(systemMatches.count <= 1 && photosMatches.count <= 1 && frames.count == 1,
                      "Photos notification phải là một alert duy nhất; hai owner chỉ được phản chiếu cùng khung")
        guard systemMatches.count <= 1, photosMatches.count <= 1, frames.count == 1 else { return true }
        let owner = systemMatches.count == 1 ? "springboard" : "photos"
        let alert = systemMatches.count == 1 ? systemMatches[0].alert : photosMatches[0].alert
        let alertFrame = alert.frame
        let viewport = system.frame
        let raw = alert.buttons.matching(NSPredicate(format: "label == %@", "Don’t Allow")).allElementsBoundByIndex
        var rows: [[String: Any]] = []
        var deny: [XCUIElement] = []
        var signatures: [String] = []
        for button in raw {
            let snapshot = try? button.snapshot()
            let exists = button.exists
            let frame = button.frame
            let enabled = button.isEnabled
            let hittable = button.isHittable
            let contained = viewport.contains(frame)
            let insideAlert = alertFrame.contains(frame)
            let base = insideViewport(button, viewport: viewport)
            rows.append(["label": button.label, "exists": exists, "frame": String(describing: frame),
                         "snapshotAvailable": snapshot != nil,
                         "snapshotFrame": snapshot.map { String(describing: $0.frame) } ?? "unavailable",
                         "enabled": enabled, "hittable": hittable, "viewportContains": contained,
                         "alertContains": insideAlert, "baseInsideViewport": base])
            if exists && enabled && hittable && contained && base && insideAlert,
               let snapshot = snapshot, snapshot.frame == frame {
                deny.append(button)
                signatures.append("\(owner)|\(snapshot.identifier)|\(snapshot.label)|\(snapshot.frame)|\(alertFrame)|\(viewport)")
            }
        }
        let unique = raw.count == 1 && deny.count == 1
        let signature = unique ? signatures[0] : nil
        let stable = signature != nil && signature == previousPhotosDenyState
        photosDenyReadinessTrace.append([
            "uptime": ProcessInfo.processInfo.systemUptime, "owner": owner, "verifiedTitle": expected,
            "systemMatches": systemMatches.count, "photosMatches": photosMatches.count,
            "alertFrame": String(describing: alertFrame), "viewport": String(describing: viewport),
            "rawCandidateCount": raw.count, "eligibleCount": deny.count, "candidates": rows,
            "stableWithPreviousSnapshot": stable
        ])
        previousPhotosDenyState = signature
        guard unique && stable else { return true }
        XCTAssertEqual(deny.count, 1, "Chỉ chạm một Don’t Allow thật bên trong Photos notification đã xác minh")
        evidence(phase + "-photos-notifications-before-deny", app: system)
        note(phase + "-photos-notification-owners",
             "owners=\(matches.map { $0.owner })\nverifiedTitle=\(expected)\nframes=\(frames)\nstableSnapshots=2")
        let button = deny[0]
        guard button.isEnabled, insideViewport(button, viewport: system.frame),
              alert.frame.contains(button.frame) else {
            previousPhotosDenyState = nil
            return true
        }
        declinedPhotosNotifications = true
        button.tap()
        return true
    }

    @MainActor
    private func photosWelcomeAbsentContext(_ photos: XCUIApplication) -> Bool {
        guard photos.state == .runningForeground else { return false }
        let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let appAlerts = photos.alerts.allElementsBoundByIndex.filter { $0.exists }
        let systemAlerts = system.alerts.allElementsBoundByIndex.filter { $0.exists }
        let alerts = appAlerts + systemAlerts
        if !alerts.isEmpty {
            let expected = "photos would like to send you notifications"
            guard appAlerts.count <= 1, systemAlerts.count <= 1, alerts.allSatisfy({ alert in
                self.normalized(alert.label) == expected || alert.staticTexts.allElementsBoundByIndex
                    .contains { self.normalized($0.label) == expected }
            }) else { return false }
            // Hai owner có thể phản chiếu cùng một native alert, không chấp nhận hai prompt khác nhau.
            return appAlerts.isEmpty || systemAlerts.isEmpty || appAlerts[0].frame == systemAlerts[0].frame
        }
        return photosLibraryOwnerReady(photos) && photos.sheets.count == 0 &&
            photos.descendants(matching: .popover).count == 0 &&
            photos.scrollViews.matching(NSPredicate(format: "identifier == %@", "content_scroll_view"))
                .allElementsBoundByIndex.count == 1
    }

    @MainActor
    private func preparePhotosFirstRun(_ photos: XCUIApplication, phase: String) -> Bool {
        // Setup OS có hai ngân sách riêng; không lấy thời gian từ Library20 hay oracle Share/TCC.
        if (!continuedPhotosWelcome && !verifiedPhotosWelcomeAbsent) || !declinedPhotosNotifications {
            note(phase + "-setup-budget", "Photos welcome:20s; Photos notification:20s; Library readiness:20s. Test total remains600s.")
        }
        let welcome = photos.staticTexts.matching(NSPredicate(format: "label == %@", "What’s New in Photos"))
        if !continuedPhotosWelcome && !verifiedPhotosWelcomeAbsent {
            var closed = false
            waitUntil("Photos first-run welcome phải đóng sau một lần Continue thực", timeout: 20) {
                if self.continuedPhotosWelcome {
                    closed = welcome.count == 0
                    return closed
                }
                let titles = welcome.allElementsBoundByIndex
                if titles.isEmpty && self.photosWelcomeAbsentContext(photos) {
                    self.verifiedPhotosWelcomeAbsent = true
                    closed = true
                    self.note(phase + "-welcome-not-presented", "verifiedAbsent=true\ncontinueTapCount=0")
                    return true
                }
                guard titles.count == 1, self.insideViewport(titles[0], app: photos) else { return false }
                let controls = self.visibleButtons(photos, labels: ["Continue"])
                guard controls.count == 1 else { return false }
                self.evidence(phase + "-welcome-before-continue", app: photos)
                self.continuedPhotosWelcome = true
                self.note(phase + "-welcome-continue-count", "continueTapCount=1")
                controls[0].tap()
                return false
            }
            XCTAssertTrue((continuedPhotosWelcome || verifiedPhotosWelcomeAbsent) && closed, "Photos welcome phải được đóng qua UI thật hoặc vắng mặt trong context OS đã xác minh")
            guard (continuedPhotosWelcome || verifiedPhotosWelcomeAbsent) && closed else {
                observePhotosReadinessFailure(photos, phase: phase + "-welcome-setup")
                return false
            }
        }
        if !declinedPhotosNotifications {
            previousPhotosDenyState = nil
            photosDenyReadinessTrace = []
            var closed = false
            waitUntil("Photos notification phải có một Don’t Allow actionable ổn định rồi đóng", timeout: 20) {
                let present = self.dismissPhotosNotificationsIfPresent(photos, phase: phase)
                closed = self.declinedPhotosNotifications && !present
                return closed
            }
            let trace: [String: Any] = ["closed": closed, "declined": declinedPhotosNotifications,
                                        "samples": photosDenyReadinessTrace]
            if let data = try? JSONSerialization.data(withJSONObject: trace, options: [.prettyPrinted, .sortedKeys]) {
                note(phase + "-photos-deny-readiness", String(decoding: data, as: UTF8.self))
            } else {
                note(phase + "-photos-deny-readiness", "Unable to encode native readiness observations")
            }
            XCTAssertTrue(declinedPhotosNotifications && closed, "Photos notification setup phải có đúng một lần từ chối và đóng")
            guard declinedPhotosNotifications && closed else {
                evidence(phase + "-photos-notification-failed-system", app: XCUIApplication(bundleIdentifier: "com.apple.springboard"))
                observePhotosReadinessFailure(photos, phase: phase + "-notification-setup")
                return false
            }
        }
        return true
    }

    @MainActor
    private func openPhotosLibrary(_ photos: XCUIApplication, phase: String) -> Bool {
        evidence(phase + "-before-navigation", app: photos)
        let tabs = photos.tabBars.buttons.matching(NSPredicate(format: "label IN %@", libraryLabels as NSArray))
            .allElementsBoundByIndex.filter { $0.exists && self.insideViewport($0, app: photos) }
        XCTAssertLessThanOrEqual(tabs.count, 1, "Photos Library tab phải có đúng một nhãn candidate hoặc đã ở Library")
        guard tabs.count <= 1 else { return false }
        if let tab = tabs.first { tab.tap() }
        guard preparePhotosFirstRun(photos, phase: phase) else { return false }
        let heading = photos.navigationBars.matching(NSPredicate(format: "label IN %@", libraryLabels as NSArray))
        let title = photos.staticTexts.matching(NSPredicate(format: "label IN %@", libraryLabels as NSArray))
        let welcome = photos.staticTexts.matching(NSPredicate(format: "label == %@", "What’s New in Photos"))
        // Library giữ ngân sách 20 giây sau khi hai bước setup Photos đã hoàn tất.
        waitUntil("Photos phải đóng welcome đã xác minh và hiển thị Library thực", timeout: 20) {
            if self.dismissPhotosNotificationsIfPresent(photos, phase: phase) { return false }
            if welcome.count > 0 {
                let titles = welcome.allElementsBoundByIndex
                guard titles.count == 1, self.insideViewport(titles[0], app: photos),
                      !self.continuedPhotosWelcome else { return false }
                let controls = self.visibleButtons(photos, labels: ["Continue"])
                guard controls.count == 1 else { return false }
                self.evidence(phase + "-welcome-before-continue", app: photos)
                self.continuedPhotosWelcome = true
                self.note(phase + "-welcome-continue-count", "continueTapCount=1")
                controls[0].tap()
                return false
            }
            let hasGridOrEmpty = self.hasReadyPhotosAsset(photos) ||
                photos.staticTexts.matching(NSPredicate(format: "label IN %@", self.emptyLabels as NSArray))
                    .allElementsBoundByIndex.contains { $0.exists && self.insideViewport($0, app: photos) }
            let librarySelected = heading.count > 0 || title.count > 0 || (tabs.count == 1 && tabs[0].isSelected)
            return photos.state == .runningForeground && librarySelected && hasGridOrEmpty
        }
        evidence(phase + "-library", app: photos)
        XCTAssertEqual(welcome.count, 0, "Welcome Photos phải đóng sau tối đa một lần Continue thực")
        let hasGridOrEmpty = hasReadyPhotosAsset(photos) ||
            photos.staticTexts.matching(NSPredicate(format: "label IN %@", emptyLabels as NSArray))
                .allElementsBoundByIndex.contains { $0.exists && self.insideViewport($0, app: photos) }
        let ready = photos.state == .runningForeground && welcome.count == 0 && hasGridOrEmpty &&
            (heading.count > 0 || title.count > 0 || (tabs.count == 1 && tabs[0].isSelected))
        if !ready { observePhotosReadinessFailure(photos, phase: phase) }
        XCTAssertTrue(ready, "Photos must still expose its verified library before proceeding")
        return ready
    }

    @MainActor
    private func observePhotosReadinessFailure(_ photos: XCUIApplication, phase: String) {
        guard !capturedPhotosReadinessDiagnostic else { return }
        capturedPhotosReadinessDiagnostic = true
        // Chỉ đọc sau lượt chờ readiness; các phép đo tuần tự không phải snapshot nguyên tử.
        let started = ProcessInfo.processInfo.systemUptime
        let state = photos.state
        let viewport = photos.frame
        let frameValues: (CGRect) -> [String: Any] = { frame in
            if frame.isNull || frame.isInfinite {
                return ["isNull": frame.isNull, "isInfinite": frame.isInfinite]
            }
            return ["x": Double(frame.minX), "y": Double(frame.minY),
                    "width": Double(frame.width), "height": Double(frame.height)]
        }
        var windows: [[String: Any]] = []
        for (index, window) in photos.windows.allElementsBoundByIndex.enumerated() {
            windows.append(["index": index, "frame": frameValues(window.frame)])
        }
        let libraries = photos.scrollViews.matching(identifier: "content_scroll_view").allElementsBoundByIndex
        var scopes: [[String: Any]] = []
        for (index, library) in libraries.enumerated() {
            scopes.append(["index": index, "frame": frameValues(library.frame),
                           "rawImageCount": library.images.matching(identifier: "PXGGridLayout-Info").count])
        }
        let rawImages = photos.images.matching(identifier: "PXGGridLayout-Info").allElementsBoundByIndex
        var images: [[String: Any]] = []
        for (index, image) in rawImages.enumerated() {
            var row: [String: Any] = ["index": index]
            do {
                let snapshot = try image.snapshot()
                let values: [String: Any] = [
                    "type": String(describing: snapshot.elementType),
                    "typeRawValue": Int(snapshot.elementType.rawValue),
                    "label": snapshot.label, "identifier": snapshot.identifier,
                    "frame": frameValues(snapshot.frame)
                ]
                row["snapshot"] = values
            } catch {
                row["snapshotError"] = String(describing: error)
            }
            let exists = image.exists
            let frame = image.frame
            let hittable = image.isHittable
            let intersection = viewport.intersection(frame)
            let contained = viewport.contains(frame)
            row["liveExists"] = exists
            row["liveFrame"] = frameValues(frame)
            row["liveIsHittable"] = hittable
            row["viewportContains"] = contained
            row["intersection"] = frameValues(intersection)
            row["frameAtLeast44"] = !frame.isNull && !frame.isInfinite && frame.width >= 44 && frame.height >= 44
            row["intersectionAtLeast44"] = !intersection.isNull && !intersection.isInfinite && intersection.width >= 44 && intersection.height >= 44
            row["computedInsideViewport"] = exists && frame.width > 0 && frame.height > 0 && contained && hittable
            row["baseInsideViewport"] = insideViewport(image, viewport: viewport)
            images.append(row)
        }
        let tabs = photos.tabBars.buttons.matching(NSPredicate(format: "label IN %@", libraryLabels as NSArray))
            .allElementsBoundByIndex
        var tabValues: [[String: Any]] = []
        for tab in tabs {
            tabValues.append(["label": tab.label, "identifier": tab.identifier, "frame": frameValues(tab.frame),
                              "exists": tab.exists, "selected": tab.isSelected, "hittable": tab.isHittable])
        }
        let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        var values: [String: Any] = [
            "observationStartedUptime": started,
            "photosState": String(describing: state), "photosStateRawValue": Int(state.rawValue),
            "viewport": frameValues(viewport),
            "windows": windows, "rawLibraryCount": libraries.count, "libraryScopes": scopes,
            "rawExactImageCount": rawImages.count, "images": images,
            "headingCount": photos.navigationBars.matching(NSPredicate(format: "label IN %@", libraryLabels as NSArray)).count,
            "titleCount": photos.staticTexts.matching(NSPredicate(format: "label IN %@", libraryLabels as NSArray)).count,
            "rawTabCount": tabs.count, "tabs": tabValues,
            "welcomeTitleCount": photos.staticTexts.matching(NSPredicate(format: "label == %@", "What’s New in Photos")).count,
            "photosAlertCount": photos.alerts.count, "springboardAlertCount": system.alerts.count,
            "continuedPhotosWelcome": continuedPhotosWelcome,
            "declinedPhotosNotifications": declinedPhotosNotifications
        ]
        values["observationEndedUptime"] = ProcessInfo.processInfo.systemUptime
        let message: String
        do {
            let data = try JSONSerialization.data(withJSONObject: values, options: [.prettyPrinted, .sortedKeys])
            message = String(decoding: data, as: UTF8.self)
        } catch {
            message = "Photos readiness diagnostic encoding error: \(error)"
        }
        note(phase + "-readiness-diagnostic", message)
        evidence(phase + "-readiness-diagnostic", app: photos)
    }

    @MainActor
    private func photosLibraryOwnerReady(_ photos: XCUIApplication) -> Bool {
        let viewport = photos.frame
        let tabs = photos.tabBars.buttons.matching(NSPredicate(format: "identifier == %@", "LibraryTab"))
            .allElementsBoundByIndex
        return photos.state == .runningForeground && tabs.count == 1 && tabs[0].isSelected &&
            tabs[0].isEnabled && insideViewport(tabs[0], viewport: viewport) &&
            visibleButtons(photos, labels: ["Select"]).count == 1 &&
            visibleButtons(photos, labels: ["Edit", "Sửa", "Chỉnh sửa"]).isEmpty &&
            photos.alerts.count == 0 && photos.sheets.count == 0 &&
            XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.count == 0 &&
            photos.staticTexts.matching(NSPredicate(format: "label == %@", "What’s New in Photos")).count == 0
    }

    @MainActor
    private func fullyVisiblePhoto(_ image: XCUIElement, viewport: CGRect) -> Bool {
        guard image.exists, let snapshot = try? image.snapshot(), snapshot.elementType == .image,
              snapshot.identifier == "PXGGridLayout-Info", !snapshot.label.isEmpty else { return false }
        let frame = image.frame
        return frame.minX.isFinite && frame.minY.isFinite && frame.width.isFinite && frame.height.isFinite &&
            frame.width >= 44 && frame.height >= 44 && viewport.contains(frame)
    }

    @MainActor
    private func hasReadyPhotosAsset(_ photos: XCUIApplication) -> Bool {
        guard photosLibraryOwnerReady(photos) else { return false }
        let libraries = photos.scrollViews.matching(NSPredicate(format: "identifier == %@", "content_scroll_view"))
            .allElementsBoundByIndex
        guard libraries.count == 1 else { return false }
        let first = libraries[0].images.matching(NSPredicate(format: "identifier == %@", "PXGGridLayout-Info")).firstMatch
        // Đây chỉ là inventory đọc được; hành động mở ảnh phải có witness riêng bên dưới.
        return fullyVisiblePhoto(first, viewport: photos.frame)
    }

    @MainActor
    private func photosAssets(_ photos: XCUIApplication) -> [XCUIElement] {
        let libraries = photos.scrollViews.matching(NSPredicate(format: "identifier == %@", "content_scroll_view"))
            .allElementsBoundByIndex
        guard libraries.count == 1 else { return [] }
        let viewport = photos.frame
        return libraries[0].images.matching(NSPredicate(format: "identifier == %@", "PXGGridLayout-Info"))
            .allElementsBoundByIndex.filter { self.fullyVisiblePhoto($0, viewport: viewport) }
    }

    @MainActor
    private func closePhotoFrames(_ first: CGRect, _ second: CGRect) -> Bool {
        // Chỉ dung sai stability; containment viewport bên trên vẫn tuyệt đối.
        let tolerance = 0.5 / UIScreen.main.scale
        return abs(first.minX - second.minX) <= tolerance && abs(first.minY - second.minY) <= tolerance &&
            abs(first.width - second.width) <= tolerance && abs(first.height - second.height) <= tolerance
    }

    @MainActor
    private func identifiedPhotoFrame(_ photos: XCUIApplication, key: String) -> (frame: CGRect, viewport: CGRect)? {
        guard photosLibraryOwnerReady(photos) else { return nil }
        let identity = key.components(separatedBy: "\u{001F}")
        guard identity.count == 2, identity[0] == "PXGGridLayout-Info", !identity[1].isEmpty else { return nil }
        let viewport = photos.frame
        let libraries = photos.scrollViews.matching(NSPredicate(format: "identifier == %@", "content_scroll_view"))
            .allElementsBoundByIndex
        guard libraries.count == 1 else { return nil }
        let grids = libraries[0].descendants(matching: .other)
            .matching(NSPredicate(format: "identifier == %@", "PXGGridLayout-Group")).allElementsBoundByIndex
        guard grids.count == 1 else { return nil }
        let matches = grids[0].images.matching(NSPredicate(format: "identifier == %@ AND label == %@", identity[0], identity[1]))
            .allElementsBoundByIndex
        guard matches.count == 1, let snapshot = try? matches[0].snapshot(),
              snapshot.elementType == .image, snapshot.identifier == "PXGGridLayout-Info",
              snapshot.identifier + "\u{001F}" + snapshot.label == key,
              fullyVisiblePhoto(matches[0], viewport: viewport) else { return nil }
        let frame = matches[0].frame
        let center = CGPoint(x: frame.midX, y: frame.midY)
        guard closePhotoFrames(snapshot.frame, frame), viewport.contains(snapshot.frame),
              snapshot.frame.contains(center), libraries[0].frame.contains(center), grids[0].frame.contains(center) else { return nil }
        return (frame, viewport)
    }

    @MainActor
    @discardableResult
    private func tapIdentifiedPhoto(key: String, app photos: XCUIApplication, phase: String) -> Bool {
        guard let first = identifiedPhotoFrame(photos, key: key),
              let second = identifiedPhotoFrame(photos, key: key), closePhotoFrames(first.frame, second.frame),
              closePhotoFrames(first.viewport, second.viewport) else {
            evidence(phase + "-unstable-or-ambiguous-target", app: photos)
            XCTFail("Chưa xác minh được đúng key ảnh và hai khung ổn định trong Library native; không chạm thử")
            return false
        }
        evidence(phase + "-before-real-hit", app: photos)
        guard let live = identifiedPhotoFrame(photos, key: key), closePhotoFrames(second.frame, live.frame),
              closePhotoFrames(second.viewport, live.viewport) else {
            evidence(phase + "-target-changed", app: photos)
            XCTFail("Target/Library đã đổi sau bằng chứng trước thao tác; không chạm tọa độ cũ")
            return false
        }
        let viewport = live.viewport
        note(phase + "-real-hit", "key=\(key)\nfirst=\(first)\nsecond=\(second)\nlive=\(live)\nviewport=\(viewport)\n" +
             "halfPhysicalPixelPoints=\(0.5 / UIScreen.main.scale)\npoint=\(live.frame.midX),\(live.frame.midY)\ntapCount=1\n" +
             "Image inventory không phải bằng chứng hittable; cần viewer/metadata hoặc full OCR sau thao tác.")
        photos.coordinate(withNormalizedOffset: .zero)
            .withOffset(CGVector(dx: live.frame.midX - viewport.minX, dy: live.frame.midY - viewport.minY)).tap()
        return true
    }

    @MainActor
    private func assetKey(_ cell: XCUIElement) -> String {
        cell.identifier + "\u{001F}" + cell.label
    }

    @MainActor
    private func photosSnapshot(_ photos: XCUIApplication, phase: String) -> PhotosBaseline? {
        let empty = photos.staticTexts.matching(NSPredicate(format: "label IN %@", emptyLabels as NSArray))
            .allElementsBoundByIndex.filter { $0.exists && self.insideViewport($0, app: photos) }
        let cells = photosAssets(photos)
        let keys = cells.map { self.assetKey($0) }
        evidence(phase, app: photos)
        note(phase + "-asset-keys", "visibleAXCellCount=\(cells.count)\nemptyState=\(empty.map(\.label))\n" + keys.joined(separator: "\n"))
        XCTAssertEqual(Set(keys).count, cells.count, "Mỗi ô ảnh phải có key AX riêng; không đoán ô đầu khi key trùng")
        XCTAssertTrue(cells.allSatisfy { !$0.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty },
                      "Ô Library không có tên AX thì chưa thể làm oracle ảnh mới an toàn")
        XCTAssertTrue(!cells.isEmpty || empty.count == 1, "Baseline rỗng phải có thông báo rỗng thực, không suy ra từ query trả 0")
        XCTAssertTrue(cells.isEmpty || empty.isEmpty, "Library phải hết trạng thái tải/rỗng trước khi lấy baseline")
        guard Set(keys).count == cells.count,
              cells.allSatisfy({ !$0.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }),
              (!cells.isEmpty && empty.isEmpty) || (cells.isEmpty && empty.count == 1) else { return nil }
        return PhotosBaseline(keys: Set(keys), emptyState: empty.first?.label)
    }

    @MainActor
    private func quoteParts(_ app: XCUIApplication) -> (quote: String, source: String)? {
        // Canvas aria-label lấy nguyên quoteText + “ — ” + sourceTitle từ QuoteCardModal.svelte:267.
        // Chỉ đọc AX của UI thật; không seed quote, không JS hoặc truy cập storage.
        // AX iOS 26.2: dialog và canvas đều là Other; title document cũng có dấu “ — ”.
        let modalLabel = "Tạo ảnh trích dẫn, hộp thoại web"
        let modals = app.webViews.firstMatch.descendants(matching: .other)
            .matching(NSPredicate(format: "label == %@", modalLabel)).allElementsBoundByIndex
        XCTAssertEqual(modals.count, 1, "Phải xác định đúng một modal tạo ảnh trước khi đọc canvas")
        guard modals.count == 1 else { evidence("share-quote-modal-ambiguous", app: app); return nil }
        guard let modal = try? modals[0].snapshot(), modal.elementType == .other, modal.label == modalLabel,
              modal.frame.width > 0, modal.frame.height > 0, app.frame.contains(modal.frame) else {
            evidence("share-quote-modal-frame-unavailable", app: app)
            XCTFail("Modal tạo ảnh phải có snapshot và khung thực nằm trong viewport")
            return nil
        }
        let canvasLabels = modals[0].descendants(matching: .other)
            .matching(NSPredicate(format: "label CONTAINS %@", " — ")).allElementsBoundByIndex.compactMap { element -> String? in
                guard element.exists, let snapshot = try? element.snapshot(), snapshot.elementType == .other,
                      snapshot.frame.width > 0, snapshot.frame.height > 0,
                      modal.frame.contains(snapshot.frame), app.frame.contains(snapshot.frame) else { return nil }
                return snapshot.label
            }
        XCTAssertEqual(canvasLabels.count, 1, "Trong modal phải có đúng một canvas AX thực, không gộp các node trùng nhãn")
        let labels = Set(canvasLabels)
        note("share-quote-canvas-label-candidates", labels.sorted().joined(separator: "\n"))
        XCTAssertEqual(labels.count, 1, "Phải đọc được đúng một canvas label gồm quote và nguồn trước share")
        guard canvasLabels.count == 1, labels.count == 1, let label = labels.first else { evidence("share-quote-label-unavailable", app: app); return nil }
        let pieces = label.components(separatedBy: " — ")
        XCTAssertEqual(pieces.count, 2, "Canvas quote/source phải phân biệt rõ trước khi đối chiếu ảnh Photos")
        guard pieces.count == 2 else { return nil }
        let meaningful = !normalized(pieces[0]).isEmpty && !normalized(pieces[1]).isEmpty
        XCTAssertTrue(meaningful, "The actual quote and source must both be readable before sharing")
        guard meaningful else { return nil }
        return (pieces[0], pieces[1])
    }

    @MainActor
    private func allowOwnAddPhotosPrompt(_ app: XCUIApplication) -> Bool {
        let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        waitUntil("Save Image trên runner mới phải thực sự yêu cầu quyền thêm ảnh; không pregrant hoặc bỏ qua TCC", timeout: 15) {
            app.alerts.count > 0 || system.alerts.count > 0
        }
        evidence("share-photos-tcc-app-before-action", app: app)
        evidence("share-photos-tcc-system-before-action", app: system)
        // SpringBoard và app có thể cùng expose một alert; chỉ chọn một owner có đúng một alert.
        let appAlerts = app.alerts.allElementsBoundByIndex.filter { $0.exists }
        let systemAlerts = system.alerts.allElementsBoundByIndex.filter { $0.exists }
        let alerts = systemAlerts.isEmpty ? appAlerts : systemAlerts
        XCTAssertEqual(alerts.count, 1, "Chỉ được trả lời một alert TCC của chính Tu tập")
        guard alerts.count == 1 else { return false }
        let alert = alerts[0]
        let text = normalized(([alert.label] + alert.staticTexts.allElementsBoundByIndex.map(\.label)).joined(separator: " "))
        note("share-photos-tcc-verified-text", text)
        let ownAddPhotos = text.contains("tu tap") &&
            (text.contains("photos") || text.contains("thu vien anh")) &&
            (text.contains("add") || text.contains("them") || text.contains("luu anh"))
        XCTAssertTrue(ownAddPhotos, "Không được nhấn Allow trên alert không xác minh được app + Photos + mục đích thêm/lưu ảnh")
        guard ownAddPhotos else { return false }
        let allowed = alert.buttons.matching(NSPredicate(format: "label IN %@",
            ["Allow Adding Photos", "Cho phép thêm ảnh", "Allow", "Cho phép", "OK"] as NSArray))
            .allElementsBoundByIndex.filter { $0.exists && $0.isEnabled && $0.isHittable && alert.frame.contains($0.frame) }
        XCTAssertEqual(allowed.count, 1, "TCC đã xác minh vẫn cần đúng một nút cho phép có nhãn candidate")
        guard allowed.count == 1 else { return false }
        allowed[0].tap()
        waitUntil("Alert quyền thêm ảnh phải đóng sau một lần Allow") { !alert.exists }
        return !alert.exists
    }

    @MainActor
    private func recognizedText(_ screenshot: XCUIScreenshot) throws -> String {
        guard let image = screenshot.image.cgImage else {
            throw NSError(domain: "NativeQuoteShareTests", code: 1,
                          userInfo: [NSLocalizedDescriptionKey: "Ảnh màn hình Photos không có pixel"])
        }
        let request = VNRecognizeTextRequest(completionHandler: nil)
        request.recognitionLevel = .accurate
        try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
        return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
    }

    @MainActor
    func testQuoteShareDoubleTapCancelThenSaveImageToPhotosWithPermissionAndContent() {
        // Lấy baseline từ Photos trước lần share đầu; không xóa/ghi ảnh hoặc thay quyền để dọn fixture.
        let photos = XCUIApplication(bundleIdentifier: "com.apple.mobileslideshow")
        photos.launch()
        guard openPhotosLibrary(photos, phase: "share-photos-baseline"),
              let baseline = photosSnapshot(photos, phase: "share-photos-baseline-assets") else { return }
        let app = launchGuest()
        let create = app.buttons.matching(NSPredicate(format: "label == %@", "Tạo ảnh"))
            .allElementsBoundByIndex.filter { $0.exists && $0.isEnabled }
        XCTAssertEqual(create.count, 1, "Home phải có đúng một nút Tạo ảnh của app")
        guard create.count == 1 else { evidence("share-home-create-ambiguous", app: app); return }
        tap(create[0], app: app)
        let title = app.staticTexts["Tạo ảnh trích dẫn"].firstMatch
        XCTAssertTrue(title.waitForExistence(timeout: 15))
        let loading = app.staticTexts["Đang tạo ảnh…"].firstMatch
        waitUntil("Quote thật phải render xong trước share", timeout: 30) {
            title.exists && !loading.exists && app.buttons.matching(NSPredicate(format: "label IN %@",
                ["Chia sẻ", "📤 Chia sẻ"] as NSArray)).allElementsBoundByIndex.filter { $0.exists && $0.isEnabled }.count == 1
        }
        XCTAssertFalse(app.staticTexts["Không thể tải ảnh. Vui lòng thử lại."].firstMatch.exists)
        guard let expected = quoteParts(app), let share = shareControl(app) else { return }
        XCTAssertTrue(insideViewport(share, app: app))
        share.doubleTap()
        waitUntil("Double tap Chia sẻ phải mở share sheet native có Save Image") { self.shareSheetReady(app) }
        guard nativeAction(app, labels: saveLabels, phase: "share-native-first-save-image") != nil else { return }
        XCTAssertFalse(share.isEnabled, "Share promise phải còn pending khi sheet đang sở hữu file")
        guard dismissNativeShare(app, phase: "share-native-first-cancel") else { return }
        waitUntil("Một lần Cancel phải đóng sheet và trả lại đúng modal quote có thể tương tác") {
            title.exists && share.exists && share.isEnabled && !self.shareSheetReady(app) && self.nativeShareSheetGone(app)
        }
        evidence("share-single-cancel-restores-quote", app: app)
        // Mở sheet lần hai bằng nút thật là oracle tương tác sau Cancel, không chỉ một nhãn enabled.
        guard let reopenedShare = shareControl(app) else { return }
        tap(reopenedShare, app: app)
        waitUntil("Sau Cancel phải mở được share sheet mới") { self.shareSheetReady(app) }
        guard let save = nativeAction(app, labels: saveLabels, phase: "share-native-second-save-image") else { return }
        save.tap()
        guard allowOwnAddPhotosPrompt(app) else { return }
        waitUntil("Save Image phải kết thúc share sheet và trả lại quote dùng được; không đợi toast của Files") {
            title.exists && reopenedShare.exists && reopenedShare.isEnabled && !self.shareSheetReady(app) && self.nativeShareSheetGone(app)
        }
        evidence("share-save-image-returned-to-quote", app: app)
        photos.activate()
        guard openPhotosLibrary(photos, phase: "share-photos-after-save") else { return }
        waitUntil("Photos phải xuất hiện đúng một ô mới và giữ mọi key baseline trong cùng Library", timeout: 20) {
            let keys = Set(self.photosAssets(photos).map { self.assetKey($0) })
            return baseline.keys.isSubset(of: keys) && keys.subtracting(baseline.keys).count == 1 && keys.count == baseline.keys.count + 1
        }
        guard let after = photosSnapshot(photos, phase: "share-photos-after-save-assets") else { return }
        let added = after.keys.subtracting(baseline.keys)
        XCTAssertTrue(baseline.keys.isSubset(of: after.keys))
        XCTAssertEqual(after.keys.count, baseline.keys.count + 1)
        XCTAssertEqual(added.count, 1, "Nếu AX tái chế/ẩn ô hoặc key trùng thì cần oracle host; không đoán ảnh mới nhất")
        let matches = photosAssets(photos).filter { added.contains(assetKey($0)) }
        XCTAssertEqual(matches.count, 1, "Chỉ mở ô ảnh mới đã phân biệt với baseline")
        guard matches.count == 1, added.count == 1, let addedKey = added.first else { return }
        evidence("share-photos-new-cell-before-open", app: photos)
        guard tapIdentifiedPhoto(key: addedKey, app: photos, phase: "share-photos-new-image") else { return }
        waitUntil("Ảnh mới phải mở trong trình xem Photos native") {
            photos.state == .runningForeground && self.visibleButtons(photos, labels: ["Edit", "Sửa", "Chỉnh sửa"]).count == 1
        }
        evidence("share-photos-new-image-viewer", app: photos)
        var actual = ""
        var ocrError: String?
        waitUntil("Pixel ảnh lưu trong Photos phải chứa đúng quote, nguồn và Tu Tập Phật Pháp", timeout: 15) {
            do {
                let shot = XCUIScreen.main.screenshot()
                actual = try self.recognizedText(shot)
                self.lastImageOCR = "uptime=\(ProcessInfo.processInfo.systemUptime)\nexpectedQuote=\(expected.quote)\n" +
                    "expectedSource=\(expected.source)\nrecognizedText=\n\(actual)"
                let text = self.normalized(actual)
                return photos.state == .runningForeground && text.contains(self.normalized(expected.quote)) &&
                    text.contains(self.normalized(expected.source)) && text.contains("tu tap phat phap")
            } catch {
                ocrError = String(describing: error)
                self.lastImageOCR = "OCR error: \(error)"
                return false
            }
        }
        note("share-photos-new-image-ocr", "expectedQuote=\(expected.quote)\nexpectedSource=\(expected.source)\n" +
             "baselineVisibleAXCount=\(baseline.keys.count)\nbaselineEmptyState=\(baseline.emptyState ?? "none")\n" +
             "ocrError=\(ocrError ?? "none")\nrecognizedText=\n\(actual)")
        evidence("share-photos-content-proof", app: photos)
        let text = normalized(actual)
        XCTAssertTrue(photos.state == .runningForeground && text.contains(normalized(expected.quote)) &&
                      text.contains(normalized(expected.source)) && text.contains("tu tap phat phap"),
                      "Share sheet đóng/ảnh có nhãn không thay thế được bằng chứng pixel ảnh mới trong Photos")
    }
}

// Phần còn thiếu có chủ đích, không coi test trên là đã phủ IOS-01/10 toàn bộ:
// - UI doubleTap chỉ kiểm tra contract pending/Cancel/reopen; không gọi trực tiếp nhánh EXPORT_BUSY.
// - Cleanup normal cần host snapshot tmp/tu-tap-share-* trước/mở/cancel/mở/save với container
//   lấy từ simctl get_app_container <UDID> vn.quangtu.tutam data; chụp lúc sheet đang mở để
//   chứng minh file đã tồn tại, sau completion phải xóa đúng file đó. Chưa triển khai workflow.
// - Nếu Photos AX không phân biệt được asset, host có thể diff media container trước/sau rồi
//   OCR chính PNG mới bằng Vision; phải kiểm tra chữ ký PNG/nội dung, không chỉ đếm file/nhãn.
// - Crash/force-kill cleanup cần fault injection riêng; deinit không được bảo đảm khi process chết.
// - Chưa phủ deny TCC, AirDrop/extension, iCloud hay thiết bị thật; không đăng nhập dịch vụ để né.

// QA riêng cho TOC tham chiếu; không thay 21 ca hoặc audit18 đang có.
final class NativeCopyingReferenceTests: NativeGuestUITestCase {
    private struct Fixture: Sendable {
        let id: String
        let book: String
        let titles: [String]
        let internalBlocks: Int
        let input: String
        let typed: String
        let firstAnchor: String
        let lastAnchor: String
    }

    private static let diaTang = Fixture(
        id: "dia-tang", book: "Kinh Địa Tạng Bồ Tát Bổn Nguyện",
        titles: [
            "LỜI NGUYỆN TRƯỚC KHI TỤNG KINH",
            "PHẨM 1: THẦN THÔNG TRÊN CUNG TRỜI ĐAO LỢI",
            "PHẨM 2: PHÂN THÂN TẬP HỘI",
            "PHẨM 3: QUÁN CHÚNG SINH NGHIỆP DUYÊN",
            "PHẨM 4: NGHIỆP CẢM CỦA CHÚNG SINH",
            "PHẨM 5: DANH HIỆU CỦA ĐỊA NGỤC",
            "PHẨM 6: NHƯ LAI TÁN THÁN",
            "PHẨM 7: LỢI ÍCH KẺ CÒN NGƯỜI MẤT",
            "PHẨM 8: CÁC VUA DIÊM LA KHEN NGỢI",
            "PHẨM 9: XƯNG DANH HIỆU CHƯ PHẬT",
            "PHẨM 10: SO SÁNH NHƠN DUYÊN CÔNG ĐỨC CỦA SỰ BỐ THÍ",
            "PHẨM 11: ĐỊA THẦN HỘ PHÁP",
            "PHẨM 12: THẤY NGHE ĐƯỢC LỢI ÍCH",
            "PHẨM 13: DẶN DÒ CỨU ĐỘ NHÂN THIÊN",
            "PHÁT NGUYỆN & HỒI HƯỚNG"
        ], internalBlocks: 42,
        input: "TINH KHAU NGHIEP CHON NGON", typed: "TỊNH KHẨU NGHIỆP CHƠN NGÔN",
        firstAnchor: "TỊNH KHẨU NGHIỆP CHƠN NGÔN", lastAnchor: "Liên Trì Hải Hội Phật")

    private static let phapHoa = Fixture(
        id: "phap-hoa", book: "Kinh Diệu Pháp Liên Hoa",
        titles: [
            "Phẩm 1: Phẩm Tựa",
            "Phẩm 2:  Phẩm Phương Tiện",
            "Phẩm 3: Phẩm Thí Dụ",
            "Phẩm 4: Phẩm Tín Giải",
            "Phẩm 5: Phẩm Dược Thảo Dụ",
            "Phẩm 6: Phẩm Thọ Ký",
            "Phẩm 7: Phẩm Hoá Thành Dụ",
            "Phẩm 8: Phẩm Ngũ Bá Đệ Tử Thọ Ký",
            "Phẩm 9: Phẩm Thọ Học Vô Học Nhân Ký",
            "Phẩm 10: Phẩm Pháp Sư",
            "Phẩm 11: Phẩn Hiện Bảo Tháp",
            "Phẩm 12: Phẩm Đề Bà Đạt Đa",
            "Phẩm 13: Phẩm Trì",
            "Phẩm 14: Phẩm An Lạc Hạnh",
            "Phẩm 15: Phẩm Tùng Địa Dũng Xuất",
            "Phẩm 16: Phẩm Như Lai Thọ Lượng",
            "Phẩm 17: Phẩm Phân Biệt",
            "Phẩm 18: Phẩm Tuỳ Hỷ Công Đức",
            "Phẩm 19: Phẩm Pháp Sư Công Đức",
            "Phẩm 20: Phẩm Thường Bất Khinh Bồ Tát",
            "Phẩm 21: Phẩm Như Lai Thần Lực",
            "Phẩm 22: Phẩm Chúc Luỹ",
            "Phẩm 23: Phẩm Dược Vương Bồ Tát Bổn Sự",
            "Phẩm 24: Phẩm Diệu Âm Bồ Tát",
            "Phẩm 25: Phẩm Quán Thế Âm Bồ Tát Phổ Môn",
            "Phẩm 26: Phẩm Đà La Ni",
            "Phẩm 27: Phẩm Diệu Trang Nghiêm Vương Bổn Sự",
            "Phẩm 28: Phẩm Phổ Hiền Bồ Tát Khuyến Phát"
        ], internalBlocks: 40,
        input: "NGHI THUC SAM HOI TRUOC KHI TUNG KINH", typed: "NGHI THỨC SÁM HỐI TRƯỚC KHI TỤNG KINH",
        firstAnchor: "NGHI THỨC SÁM HỐI TRƯỚC KHI TỤNG KINH", lastAnchor: "PHẨM \"PHỒ-HIỀN BỔ-TÁT KHUYẾN-PHÁT\"")

    private static let langNghiem = Fixture(
        id: "lang-nghiem", book: "Kinh Thủ Lăng Nghiêm",
        titles: [
            "Quyển 1",
            "Quyển 2",
            "Quyển 3",
            "Quyển 4",
            "Quyển 5",
            "Quyển 6",
            "Quyển 7",
            "Quyển 8",
            "Quyển 9",
            "Quyển 10"
        ], internalBlocks: 57,
        input: "NGHI THUC SAM HOI TRUOC KHI TUNG KINH", typed: "NGHI THỨC SÁM HỐI TRƯỚC KHI TỤNG KINH",
        firstAnchor: "NGHI THỨC SÁM HỐI TRƯỚC KHI TỤNG KINH", lastAnchor: "KINH THỦ-LĂNG-NGHIÊM QUYỂN MƯỜI")

    private static let duocSu = Fixture(
        id: "duoc-su", book: "KINH DƯỢC SƯ",
        titles: [
            "KINH DƯỢC SƯ"
        ], internalBlocks: 28,
        input: "KINH DUOC SU", typed: "KINH DƯỢC SƯ",
        firstAnchor: "Đốt nén tâm hương trước Phật đài", lastAnchor: "Tự quy y Tăng")

    @MainActor
    func testNativeCopyingLockedModesArchiveAndResume() {
        // Simulator có thể trả trạng thái quyền sau ~35 giây; xử lý hộp thoại trước khi chọn kinh.
        let app = launchGuest(retryBlankWebView: false, startupPromptTimeout: 45)
        print("[TutamQAStartup] ready=true relaunchCount=0")
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        func unique(_ query: XCUIElementQuery, _ phase: String, hittable: Bool = false) -> XCUIElement? {
            let matches = query.allElementsBoundByAccessibilityElement.filter { !hittable || $0.isHittable }
            guard matches.count == 1 else {
                evidence("copying-locked-ambiguous-" + phase, app: app)
                XCTFail("Copying \(phase) requires one actual AX control, received \(matches.count)")
                return nil
            }
            return matches[0]
        }
        @MainActor func tapReady(_ element: XCUIElement) {
            // Sau End, native Filesystem còn đang mở lượt mới dù tiêu đề đã hiện.
            // Chờ control thực sẵn sàng rồi chạm đúng một lần, không thử chạm cứu hộ.
            waitUntil("Copying control must finish its pending state before the single tap", timeout: 15) {
                app.state == .runningForeground && element.exists && element.isEnabled && element.isHittable
            }
            tapVisible(element, app: app)
        }
        func editor() -> XCUIElement? {
            let editors = app.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn"))
            XCTAssertTrue(editors.firstMatch.waitForExistence(timeout: 15))
            return unique(editors, "editor")
        }
        func value(_ editor: XCUIElement) -> String? {
            guard let snapshot = try? editor.snapshot(), snapshot.elementType == .textView,
                  snapshot.label == "Tự gõ bản chép của bạn", let text = snapshot.value as? String else {
                XCTFail("Must read actual editor value"); return nil
            }
            return text
        }
        func done() {
            guard let button = unique(app.toolbars.buttons.matching(NSPredicate(format: "label IN %@",
                ["Done", "Xong", "Hoàn tất"] as NSArray)), "done") else { return }
            tapReady(button)
        }
        func chooseMode(_ label: String) {
            // Cây AX của iOS 27.2 báo input radio HTML là Other với value 0/1.
            let modes = app.otherElements.matching(NSPredicate(format: "label == %@", label))
            XCTAssertTrue(modes.firstMatch.waitForExistence(timeout: 15))
            guard let mode = unique(modes, "mode") else { return }
            XCTAssertEqual(String(describing: mode.value ?? ""), "0")
            tapReady(mode)
            XCTAssertEqual(String(describing: mode.value ?? ""), "1")
            let otherLabel = label == "Chép chữ thường" ? "Chép chữ mờ" : "Chép chữ thường"
            guard let other = unique(app.otherElements.matching(NSPredicate(format: "label == %@", otherLabel)), "other-mode") else { return }
            XCTAssertEqual(String(describing: other.value ?? ""), "0", "Mỗi lượt chỉ chọn một chế độ")
            guard let start = unique(app.buttons.matching(NSPredicate(format: "label == %@", "Bắt đầu chép")), "start") else { return }
            XCTAssertTrue(start.isEnabled)
            tapReady(start)
        }
        let books = app.switches.matching(NSPredicate(format: "label == %@", "01 KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN 13 phẩm"))
        XCTAssertTrue(books.firstMatch.waitForExistence(timeout: 45))
        guard let book = unique(books, "book") else { return }
        tapReady(book)
        let guides = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Tôi đã đọc, tiếp tục chép"))
        XCTAssertTrue(guides.firstMatch.waitForExistence(timeout: 30))
        guard let guide = unique(guides, "guide") else { return }
        tapReady(guide)
        let start = app.buttons.matching(NSPredicate(format: "label == %@", "Bắt đầu chép"))
        XCTAssertTrue(start.firstMatch.waitForExistence(timeout: 15))
        XCTAssertFalse(start.firstMatch.isEnabled, "A fresh run must require an explicit single mode choice")
        chooseMode("Chép chữ thường")
        guard let normal = editor(), let empty = value(normal) else { return }
        XCTAssertTrue(empty.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
        guard empty.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label == %@", "Chữ thường · Đã chọn cho lượt này")).firstMatch.exists)
        XCTAssertFalse(app.switches.matching(NSPredicate(format: "label == %@", "Chữ mờ")).firstMatch.exists)
        let raw = "Nam mo\nGhi chu tu do\n\n"
        tapReady(normal)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        normal.typeText(raw)
        done()
        guard let normalValue = value(normal) else { return }
        let lines = normalValue.components(separatedBy: CharacterSet.newlines).map { words($0) }.filter { !$0.isEmpty }
        XCTAssertEqual(lines, ["Nam mo", "Ghi chu tu do"], "Normal case, arbitrary words and manual lines must remain freeform")
        evidence("copying-locked-normal-freeform", app: app)
        guard let end = unique(app.buttons.matching(NSPredicate(format: "label == %@", "Kết thúc chép")), "end") else { return }
        tapReady(end)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "bạn sẽ phải chép lại từ đầu")).firstMatch.exists)
        guard let keep = unique(app.buttons.matching(NSPredicate(format: "label == %@", "Chép tiếp")), "cancel-end") else { return }
        tapReady(keep)
        XCTAssertEqual(value(normal), normalValue)
        tapReady(end)
        guard let confirm = unique(app.buttons.matching(NSPredicate(format: "label == %@", "Kết thúc chép")), "confirm-end", hittable: true) else { return }
        tapReady(confirm)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label == %@", "Đã kết thúc lượt chép")).firstMatch.waitForExistence(timeout: 15))
        guard let next = unique(app.buttons.matching(NSPredicate(format: "label == %@", "Bắt đầu lượt mới")), "new-run") else { return }
        tapReady(next)
        chooseMode("Chép chữ mờ")
        guard let traced = editor(), let fresh = value(traced) else { return }
        XCTAssertTrue(fresh.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
        guard fresh.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        assertCopyingReferencePanel(app, visible: false)
        tapReady(traced)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        traced.typeText("tinh")
        XCTAssertEqual(words(value(traced) ?? ""), "TỊNH")
        let beforeSpacing = value(traced)
        traced.typeText(" \n \n")
        XCTAssertEqual(value(traced), beforeSpacing, "Ghost ignores manual spacing and line breaks")
        traced.typeText("khau")
        XCTAssertEqual(words(value(traced) ?? ""), "TỊNH KHẨU")
        done()
        evidence("copying-locked-ghost-adjacent", app: app)
        XCUIDevice.shared.press(.home)
        app.activate()
        guard let resumed = editor() else { return }
        XCTAssertEqual(words(value(resumed) ?? ""), "TỊNH KHẨU")
        // WebKit exposes duplicate AX StaticText nodes for one DOM span. Require the same observed
        // frame for all matches, then tap its trailing glyph edge rather than the editor center.
        let ink = resumed.staticTexts.matching(NSPredicate(format: "label == %@", "TỊNH KHẨU")).allElementsBoundByAccessibilityElement
        guard let lastInk = ink.first else { evidence("copying-locked-missing-ink", app: app); XCTFail("Must resolve actual last typed span"); return }
        let inkFrame = lastInk.frame
        XCTAssertTrue(inkFrame.width > 0 && inkFrame.height > 0 && ink.allSatisfy { $0.frame == inkFrame })
        lastInk.coordinate(withNormalizedOffset: CGVector(dx: 1, dy: 0.5)).tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        resumed.typeText("nghiep")
        XCTAssertEqual(words(value(resumed) ?? ""), "TỊNH KHẨU NGHIỆP")
        done()
        evidence("copying-locked-ghost-native-resume", app: app)
        for iteration in 1...4 {
            app.terminate()
            app.launch()
            XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 30))
            waitForStartupCoverToClear(app)
            deferStartupNotificationPrompt(app, timeout: 15)
            openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
            XCTAssertTrue(books.firstMatch.waitForExistence(timeout: 45))
            guard let reopenedBook = unique(books, "reopened-book") else { return }
            tapReady(reopenedBook)
            XCTAssertTrue(guides.firstMatch.waitForExistence(timeout: 30))
            guard let reopenedGuide = unique(guides, "reopened-guide") else { return }
            tapReady(reopenedGuide)
            guard let reopenedEditor = editor() else { return }
            XCTAssertEqual(words(value(reopenedEditor) ?? ""), "TỊNH KHẨU NGHIỆP")
            XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label == %@", "Chữ mờ · Đã chọn cho lượt này")).firstMatch.exists)
            XCTAssertFalse(app.otherElements.matching(NSPredicate(format: "label == %@", "Chép chữ thường")).firstMatch.exists)
            evidence("copying-locked-ghost-cold-reopen-\(iteration)", app: app)
            print("[TutamQAColdReopen] passed=\(iteration)")
        }
        // The host independently checks current Ghost bytes, locked manifest mode and exact archived Normal bytes.
    }

    @MainActor
    func testNativeCopyingTOCChapterRoundTripAndGhostPreserveBothDrafts() {
        let app = launchGuest(retryBlankWebView: true)
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        let fixture = Self.diaTang

        func bound(_ query: XCUIElementQuery, _ phase: String) -> XCUIElement? {
            let matches = query.allElementsBoundByAccessibilityElement
            guard matches.count == 1 else {
                XCTFail("Round-trip \(phase) phải có đúng một control AX thực, nhận \(matches.count)")
                return nil
            }
            return matches[0]
        }
        func editorShowing(_ expected: String) -> XCUIElement? {
            guard let editor = bound(app.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn")), "editor"),
                  let snapshot = try? editor.snapshot(), snapshot.elementType == .textView,
                  snapshot.label == "Tự gõ bản chép của bạn" else {
                XCTFail("Round-trip phải đọc được giá trị của editor thực")
                return nil
            }
            if expected.isEmpty {
                let value = snapshot.value as? String
                let placeholder = snapshot.placeholderValue
                let empty = snapshot.value == nil || value == ""
                    || (placeholder?.isEmpty == false && value == placeholder)
                XCTAssertTrue(empty, "Chỉ gõ fixture khi editor thật rỗng hoặc đang hiện placeholder AX của chính nó")
                guard empty else { return nil }
            } else {
                guard let value = snapshot.value as? String else {
                    XCTFail("Round-trip phải đọc được prefix hiển thị, không suy từ placeholder")
                    return nil
                }
                // AX may add paragraph LFs/NBSP; compare visual words without case or Unicode folding.
                let actualWords = words(value), expectedWords = words(expected)
                XCTAssertEqual(actualWords, expectedWords, "Mỗi phẩm phải khôi phục đúng prefix hiển thị riêng")
                guard actualWords == expectedWords else { return nil }
            }
            XCTAssertTrue(snapshot.isEnabled && editor.isHittable)
            return editor
        }
        func typePrefix(_ prefix: String) {
            guard let editor = editorShowing("") else { return }
            tapVisible(editor, app: app)
            XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
            editor.typeText(prefix)
            guard let done = bound(app.toolbars.buttons.matching(NSPredicate(
                format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray
            )), "keyboard-done") else { return }
            tapVisible(done, app: app)
            XCTAssertFalse(app.keyboards.firstMatch.exists)
            _ = editorShowing(prefix)
        }
        func toggleGhostAndKeep(_ expected: String, counter: Int) {
            for state in ["1", "0"] {
                guard let ghost = bound(app.switches.matching(NSPredicate(format: "label == %@", "Chữ mờ")), "ghost") else { return }
                tapVisible(ghost, app: app)
                guard let snapshot = try? ghost.snapshot() else {
                    XCTFail("Round-trip phải đọc được công tắc Chữ mờ sau thao tác thật")
                    return
                }
                XCTAssertEqual(snapshot.value as? String, state)
                assertCopyingReferencePanel(app, visible: state == "0")
                _ = editorShowing(expected)
            }
            XCTAssertTrue(counterMatches(counter, fixture: fixture, app: app),
                          "Tắt Chữ mờ phải khôi phục counter của đúng nháp hiện tại")
        }

        let books = app.switches.matching(NSPredicate(format: "label == %@", "01 KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN 13 phẩm"))
        XCTAssertTrue(books.firstMatch.waitForExistence(timeout: 45))
        guard let book = bound(books, "book") else { return }
        tapVisible(book, app: app)
        let guides = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Tôi đã đọc, tiếp tục chép"))
        XCTAssertTrue(guides.firstMatch.waitForExistence(timeout: 30))
        guard let guide = bound(guides, "guide") else { return }
        tapVisible(guide, app: app)
        guard let ghost = bound(app.switches.matching(NSPredicate(format: "label == %@", "Chữ mờ")), "initial-ghost") else { return }
        XCTAssertEqual(ghost.value as? String, "0", "Ca mới phải bắt đầu với Chữ mờ tắt")
        XCTAssertTrue(counterMatches(0, fixture: fixture, app: app))

        guard selectReference(2, from: 0, fixture: fixture, app: app) else { return }
        XCTAssertTrue(app.staticTexts.matching(identifier: fixture.titles[2]).firstMatch.exists)
        let chapterTwoPrefix = "KINH ĐỊA TẠNG"
        typePrefix(chapterTwoPrefix)
        toggleGhostAndKeep(chapterTwoPrefix, counter: 2)
        assertReference("PHÂN THÂN TẬP HỘI", app: app)

        // Chapter 1 begins inside block 19; its fresh actual cursor is still in the opening.
        guard selectReference(1, from: 2, fixture: fixture, app: app, expectedIndex: 0) else { return }
        XCTAssertTrue(app.staticTexts.matching(identifier: fixture.titles[1]).firstMatch.exists)
        let chapterOnePrefix = "BÀI KỆ KHAI KINH"
        typePrefix(chapterOnePrefix)
        toggleGhostAndKeep(chapterOnePrefix, counter: 0)
        assertReference(fixture.firstAnchor, app: app)

        guard selectReference(2, from: 0, fixture: fixture, app: app) else { return }
        XCTAssertTrue(app.staticTexts.matching(identifier: fixture.titles[2]).firstMatch.exists)
        _ = editorShowing(chapterTwoPrefix)
        toggleGhostAndKeep(chapterTwoPrefix, counter: 2)
        assertReference("PHÂN THÂN TẬP HỘI", app: app)
        evidence("copying-chapter-two-one-two-ghost-prefixes-retained", app: app)
    }

    @MainActor
    func testCopyingDiaTangReferenceTOCAndTypedGhost() { verifyBook(Self.diaTang) }

    @MainActor
    func testCopyingPhapHoaReferenceTOCAndTypedGhost() { verifyBook(Self.phapHoa) }

    @MainActor
    func testCopyingLangNghiemReferenceTOCAndTypedGhost() { verifyBook(Self.langNghiem) }

    @MainActor
    func testCopyingDuocSuReferenceFormattingAndTypedGhost() { verifyBook(Self.duocSu) }

    private func words(_ text: String) -> String {
        text.split(whereSeparator: { $0.isWhitespace }).joined(separator: " ")
    }

    @MainActor
    private func unique(_ query: XCUIElementQuery, _ message: String, app: XCUIApplication) -> XCUIElement? {
        let matches = query.allElementsBoundByIndex
        guard matches.count == 1 else {
            evidence("copying-ambiguous-" + message, app: app)
            XCTFail("\(message): cần đúng một phần tử AX thực, nhận \(matches.count)")
            return nil
        }
        return matches[0]
    }

    private struct TOCRow {
        let identity: String
        let label: String
        let frame: CGRect
        let enabled: Bool
        let current: Bool
    }

    @MainActor
    private func tapVisible(_ element: XCUIElement, app: XCUIApplication) {
        guard element.isEnabled && element.isHittable else {
            evidence("copying-control-not-actionable", app: app)
            XCTFail("Control hiện tại phải enabled và có hit point thực; không chạm cứu hộ")
            return
        }
        element.tap()
    }

    @MainActor
    private func reference(_ app: XCUIApplication) -> XCUIElement? {
        let query = app.webViews.firstMatch.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Nội dung kinh mẫu"))
        guard query.count == 1 else {
            XCTFail("Phải có đúng một tài liệu kinh mẫu trong WebView hiện tại")
            return nil
        }
        return query.element
    }

    private func option(_ index: Int, fixture: Fixture) -> String {
        "\(index + 1). \(words(fixture.titles[index]))"
    }

    private func counter(_ index: Int, fixture: Fixture) -> String {
        let unit = ["lang-nghiem", "duoc-su"].contains(fixture.id) ? "Quyển" : "Phẩm"
        return "\(unit) \(index + 1)/\(fixture.titles.count)"
    }

    @MainActor
    private func counterMatches(_ index: Int, fixture: Fixture, app: XCUIApplication) -> Bool {
        let expected = counter(index, fixture: fixture)
        // The observed output has an exact StaticText child; avoid exporting the entire sutra AX tree.
        return app.webViews.firstMatch.staticTexts.matching(identifier: expected).firstMatch.exists
    }

    @MainActor
    private func snapshotTexts(_ snapshot: XCUIElementSnapshot) -> [String] {
        if snapshot.elementType == .staticText { return [snapshot.label] }
        return snapshot.children.flatMap { snapshotTexts($0) }
    }

    @MainActor
    private func assertReference(_ anchor: String, app: XCUIApplication) {
        guard let source = reference(app), let snapshot = try? source.snapshot() else {
            XCTFail("Không đọc được snapshot kinh mẫu thực")
            return
        }
        XCTAssertTrue(words(snapshotTexts(snapshot).joined(separator: " ")).contains(words(anchor)),
                      "Mục tham chiếu được chọn phải chứa đúng nội dung riêng của mục đó")
    }

    @MainActor
    private func assertTyped(_ expected: String, editor: XCUIElement) {
        guard let snapshot = try? editor.snapshot(), snapshot.elementType == .textView,
              snapshot.label == "Tự gõ bản chép của bạn", let value = snapshot.value as? String else {
            XCTFail("Phải đọc được editor thực và giá trị bản chép sau thao tác TOC/ghost")
            return
        }
        XCTAssertEqual(words(value), words(expected), "Bản chép phải giữ nguyên prefix thực sau thao tác TOC/ghost")
    }

    @MainActor
    private func openTOC(_ fixture: Fixture, current: Int, app: XCUIApplication) -> (dialog: XCUIElement, snapshot: XCUIElementSnapshot, rows: [TOCRow], header: CGRect)? {
        // WebKit exposes this aria-haspopup="dialog" control as Other in the native AX tree.
        let trigger = app.otherElements.matching(NSPredicate(format: "label == %@", "Mục lục"))
        waitUntil("Nút Mục lục phải sẵn sàng sau khi mở màn chép", timeout: 20) {
            guard let snapshot = try? trigger.firstMatch.snapshot() else { return false }
            return snapshot.elementType == .other && snapshot.label == "Mục lục" && snapshot.isEnabled
        }
        guard trigger.count == 1 else { XCTFail("Phải có đúng một nút Mục lục"); return nil }
        tapVisible(trigger.element, app: app)
        let candidates = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Mục lục kinh mẫu"))
        waitUntil("Nút Mục lục phải mở vùng TOC HTML của kinh mẫu") { candidates.count > 0 }
        let viewport = app.frame
        var dialogs: [(dialog: XCUIElement, snapshot: XCUIElementSnapshot, rows: [TOCRow], header: CGRect)] = []
        for candidate in candidates.allElementsBoundByIndex {
            guard let snapshot = try? candidate.snapshot(), snapshot.elementType == .other,
                  let structure = tocStructure(snapshot, current: current, fixture: fixture, viewport: viewport) else { continue }
            dialogs.append((candidate, snapshot, structure.rows, structure.header))
        }
        guard dialogs.count == 1 else {
            evidence("copying-" + fixture.id + "-toc-dialog-structure", app: app)
            XCTFail("Phải có đúng một vùng TOC chứa Đóng, tiêu đề và toàn bộ Button mục tham chiếu")
            return nil
        }
        return dialogs[0]
    }

    @MainActor
    private func tocStructure(_ snapshot: XCUIElementSnapshot, current: Int, fixture: Fixture, viewport: CGRect) -> (rows: [TOCRow], header: CGRect)? {
        let expected = Set(fixture.titles.indices.map { option($0, fixture: fixture) })
        var pending = snapshot.children
        var rows: [TOCRow] = []
        var closes: [CGRect] = []
        var headings: [CGRect] = []
        while let node = pending.popLast() {
            if node.elementType == .button {
                let label = words(node.label)
                if label == "Đóng" { closes.append(node.frame) }
                else {
                    let suffix = " Đang xem"
                    let suffixPresent = label.hasSuffix(suffix)
                    let identity = suffixPresent ? String(label.dropLast(suffix.count)) : label
                    let marker = suffixPresent || snapshotTexts(node).contains { words($0) == "Đang xem" }
                    rows.append(TOCRow(identity: identity, label: node.label, frame: node.frame, enabled: node.isEnabled, current: marker))
                }
            }
            if node.elementType == .staticText && words(node.label) == "Mục lục kinh mẫu" { headings.append(node.frame) }
            pending.append(contentsOf: node.children)
        }
        let marked = rows.filter { $0.current }
        let bounds = snapshot.frame.intersection(viewport)
        guard closes.count == 1, headings.count == 1,
              closes[0].width >= 44, closes[0].height >= 44, bounds.contains(closes[0]),
              headings[0].width > 0, headings[0].height > 0, bounds.contains(headings[0]),
              rows.count == fixture.titles.count,
              Set(rows.map { $0.identity }) == expected,
              Set(rows.map { $0.label }).count == rows.count,
              marked.count == 1, marked[0].identity == option(current, fixture: fixture) else { return nil }
        return (rows, closes[0].union(headings[0]))
    }

    @MainActor
    private func recordTOC(_ rows: [TOCRow], fixture: Fixture) {
        let tree = XCTAttachment(string: rows.map { "button=\($0.label); frame=\($0.frame); enabled=\($0.enabled); current=\($0.current)" }.joined(separator: "\n"))
        tree.name = "copying-" + fixture.id + "-actual-html-toc-AX"
        tree.lifetime = .keepAlways
        add(tree)
        let screenshot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        screenshot.name = "copying-" + fixture.id + "-actual-html-toc"
        screenshot.lifetime = .keepAlways
        add(screenshot)
    }

    @MainActor
    private func inspectTOC(_ fixture: Fixture, app: XCUIApplication) {
        guard let opened = openTOC(fixture, current: 0, app: app) else {
            XCTFail("Không đọc được snapshot dialog TOC HTML")
            return
        }
        let dialog = opened.dialog
        recordTOC(opened.rows, fixture: fixture)
        tapVisible(dialog.buttons.matching(NSPredicate(format: "label == %@", "Đóng")).element, app: app)
        // tap() already waits for app idleness. Do not cancel an in-flight remote AX read with a nested waiter.
        XCTAssertTrue(counterMatches(0, fixture: fixture, app: app),
                      "Đóng TOC phải trả tương tác và giữ counter mục đầu")
        XCTAssertFalse(dialog.exists, "Mục lục phải đóng sau thao tác")
    }

    @MainActor
    private func selectReference(_ index: Int, from current: Int, fixture: Fixture, app: XCUIApplication, expectedIndex: Int? = nil) -> Bool {
        guard let opened = openTOC(fixture, current: current, app: app) else { return false }
        let dialog = opened.dialog
        let wanted = option(index, fixture: fixture)
        var previousVisible: [TOCRow]?
        var gestures: [String] = []
        defer {
            if !gestures.isEmpty {
                let trace = XCTAttachment(string: gestures.joined(separator: "\n"))
                trace.name = "copying-" + fixture.id + "-bounded-html-toc-gestures"
                trace.lifetime = .keepAlways
                add(trace)
            }
        }
        for attempt in 0..<14 {
            let viewport = app.frame
            guard let snapshot = attempt == 0 ? opened.snapshot : (try? dialog.snapshot()),
                  let structure = tocStructure(snapshot, current: current, fixture: fixture, viewport: viewport) else {
                evidence("copying-" + fixture.id + "-toc-structure", app: app)
                XCTFail("Không đọc được cấu trúc TOC HTML thực")
                return false
            }
            let bounds = snapshot.frame.intersection(viewport)
            let rows = structure.rows
            let header = structure.header
            guard bounds.contains(header), let target = rows.first(where: { $0.identity == wanted }) else {
                evidence("copying-" + fixture.id + "-toc-header-or-target", app: app)
                XCTFail("Phải nhận diện được header và đúng Button mục tham chiếu")
                return false
            }
            let belowHeader = CGRect(x: bounds.minX, y: max(bounds.minY, header.maxY),
                                     width: bounds.width, height: max(0, bounds.maxY - max(bounds.minY, header.maxY)))
            // WebKit includes the shared border in both AX frames; require 44pt of usable area below it.
            let visible = rows.compactMap { row -> TOCRow? in
                let usable = row.frame.intersection(belowHeader)
                guard row.enabled && usable.width >= 44 && usable.height >= 44 else { return nil }
                return TOCRow(identity: row.identity, label: row.label, frame: usable, enabled: row.enabled, current: row.current)
            }.sorted { $0.frame.minY < $1.frame.minY }
            let tolerance = 0.5 / UIScreen.main.scale
            if let previous = previousVisible, previous.count == visible.count,
               previous.allSatisfy({ old in visible.contains(where: { row in
                   row.identity == old.identity && abs(row.frame.minX - old.frame.minX) <= tolerance &&
                   abs(row.frame.minY - old.frame.minY) <= tolerance &&
                   abs(row.frame.width - old.frame.width) <= tolerance &&
                   abs(row.frame.height - old.frame.height) <= tolerance
               }) }) {
                evidence("copying-" + fixture.id + "-toc-no-progress", app: app)
                XCTFail("Gesture không làm TOC tiến triển; không kéo lặp")
                return false
            }
            if visible.contains(where: { $0.identity == wanted }) {
                let choice = dialog.buttons.matching(NSPredicate(format: "label == %@", target.label)).element
                guard choice.isEnabled && choice.isHittable else { XCTFail("Mục TOC hiện tại phải có hit point thực"); return false }
                choice.tap()
                let expectedCounter = counter(expectedIndex ?? index, fixture: fixture)
                XCTAssertTrue(app.webViews.firstMatch.staticTexts.matching(identifier: expectedCounter).firstMatch.waitForExistence(timeout: 10),
                              "Chọn mục TOC phải hoàn tất đổi nháp và hiện đúng counter")
                XCTAssertFalse(dialog.exists, "Mục lục phải đóng sau thao tác")
                return true
            }
            guard visible.count >= 2, let first = visible.first, let last = visible.last,
                  dialog.buttons.matching(NSPredicate(format: "label == %@", first.label)).element.isHittable,
                  dialog.buttons.matching(NSPredicate(format: "label == %@", last.label)).element.isHittable else {
                evidence("copying-" + fixture.id + "-toc-no-safe-rows", app: app)
                XCTFail("Hai đầu cuộn phải ở hai Button TOC thực đang nhìn thấy và hittable")
                return false
            }
            let upward: Bool
            if target.frame.minY >= last.frame.maxY { upward = true }
            else if target.frame.maxY <= first.frame.minY { upward = false }
            else { XCTFail("Mục trong vùng nhìn thấy chưa có hit point; không chạm cứu hộ"); return false }
            let from = upward ? CGPoint(x: last.frame.midX, y: last.frame.midY) : CGPoint(x: first.frame.midX, y: first.frame.midY)
            let to = upward ? CGPoint(x: first.frame.midX, y: first.frame.midY) : CGPoint(x: last.frame.midX, y: last.frame.midY)
            guard viewport.insetBy(dx: 8, dy: 8).contains(from), viewport.insetBy(dx: 8, dy: 8).contains(to) else {
                XCTFail("Gesture TOC không được chạm mép hệ thống")
                return false
            }
            gestures.append("attempt=\(attempt); wanted=\(wanted); viewport=\(viewport); header=\(header); from=\(from); to=\(to)")
            previousVisible = visible
            let origin = app.coordinate(withNormalizedOffset: .zero)
            origin.withOffset(CGVector(dx: from.x - viewport.minX, dy: from.y - viewport.minY))
                .press(forDuration: 0.05, thenDragTo: origin.withOffset(CGVector(dx: to.x - viewport.minX, dy: to.y - viewport.minY)))
        }
        evidence("copying-" + fixture.id + "-toc-unreachable", app: app)
        XCTFail("Không tới được đúng Button TOC bằng vùng cuộn đã xác minh")
        return false
    }


    @MainActor
    private func verifyBook(_ fixture: Fixture) {
        let app = launchGuest()
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        let cardLabel: String
        switch fixture.id {
        case "dia-tang": cardLabel = "01 KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN 13 phẩm"
        case "phap-hoa": cardLabel = "02 KINH DIỆU PHÁP LIÊN HOA 28 phẩm"
        case "lang-nghiem": cardLabel = "03 KINH THỦ LĂNG NGHIÊM 10 quyển"
        case "duoc-su": cardLabel = "04 KINH DƯỢC SƯ 1 quyển"
        default:
            XCTFail("Chưa xác minh nhãn thẻ native của bộ kinh này")
            return
        }
        let choices = app.webViews.firstMatch.switches.matching(NSPredicate(format: "label == %@", cardLabel))
        waitUntil("Thẻ bộ kinh thực phải sẵn sàng", timeout: 45) {
            choices.count == 1 && choices.element.isEnabled
        }
        guard let book = unique(choices, fixture.id + "-book", app: app) else { return }
        tap(book, app: app)
        let begins = app.webViews.firstMatch.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Tôi đã đọc, tiếp tục chép"))
        waitUntil("Hướng dẫn phải sẵn sàng để xác nhận", timeout: 30) { begins.count == 1 && begins.element.isEnabled }
        guard let begin = unique(begins, fixture.id + "-guide-confirm", app: app) else { return }
        tap(begin, app: app)
        inspectTOC(fixture, app: app)
        assertReference(fixture.firstAnchor, app: app)
        if fixture.id == "duoc-su" { inspectDuocSuLines(app) }

        let editorQuery = app.webViews.firstMatch.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn"))
        guard let ghost = unique(app.webViews.firstMatch.switches.matching(NSPredicate(format: "label == %@", "Chữ mờ")),
                                 fixture.id + "-ghost", app: app) else { return }
        guard editorQuery.count == 1 else { XCTFail("Phải có đúng editor thực trong WebView"); return }
        let editor = editorQuery.element
        XCTAssertEqual(ghost.value as? String, "0")
        guard let displaySelection = captureCopyingDisplayBeforeGhost(app, phase: "copying-" + fixture.id + "-before-ghost") else { return }
        assertCopyingReferencePanel(app, visible: true)
        let editorHeightWithReference = editor.frame.height
        tapVisible(ghost, app: app)
        XCTAssertEqual(ghost.value as? String, "1")
        assertCopyingReferencePanel(app, visible: false)
        waitUntil("Ẩn kinh mẫu phải dành thêm vùng viết thực cho " + fixture.id) {
            editor.frame.height > editorHeightWithReference + 1 && editor.isHittable
        }
        tapVisible(editor, app: app)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        editor.typeText(String(fixture.input.dropLast()))
        XCTAssertTrue(app.keyboards.firstMatch.exists)
        XCTAssertTrue(ghost.isEnabled)
        tapVisible(ghost, app: app)
        XCTAssertEqual(ghost.value as? String, "0")
        assertCopyingReferencePanel(app, visible: true)
        XCTAssertTrue(counterMatches(0, fixture: fixture, app: app),
                      "Tắt Chữ mờ phải trả lại đúng mục tham chiếu mà không gõ phím tiếp")
        assertReference(fixture.firstAnchor, app: app)
        XCTAssertTrue(app.keyboards.firstMatch.exists, "Tắt chữ mờ khi đang gõ phải giữ bàn phím")
        let keyboardEditorHeightWithReference = editor.frame.height
        XCTAssertTrue(ghost.isEnabled)
        tapVisible(ghost, app: app)
        XCTAssertTrue(ghost.isEnabled)
        XCTAssertEqual(ghost.value as? String, "1")
        assertCopyingReferencePanel(app, visible: false)
        XCTAssertTrue(app.keyboards.firstMatch.exists, "Bật lại chữ mờ khi đang gõ phải giữ bàn phím")
        waitUntil("Ẩn lại kinh mẫu phải giải phóng vùng viết khi bàn phím đang mở") {
            editor.frame.height > keyboardEditorHeightWithReference + 1 && editor.isHittable
        }
        // The final real key must still append at the pre-toggle caret, not replace or restart the draft.
        editor.typeText(String(fixture.input.suffix(1)))
        evidence("copying-" + fixture.id + "-ghost-keyboard", app: app)
        let doneQuery = app.toolbars.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray))
        guard let done = unique(doneQuery, fixture.id + "-keyboard-done", app: app) else { return }
        XCTAssertTrue(done.isHittable)
        done.tap()
        waitUntil("Done thực phải đóng bàn phím") { !app.keyboards.firstMatch.exists }
        tapVisible(ghost, app: app)
        XCTAssertEqual(ghost.value as? String, "0")
        assertCopyingReferencePanel(app, visible: true)
        XCTAssertTrue(counterMatches(0, fixture: fixture, app: app),
                      "Đóng bàn phím và tắt Chữ mờ phải giữ nguyên mục tham chiếu")
        assertReference(fixture.firstAnchor, app: app)
        guard assertNativeCopyingContinuousDefault(app, phase: "copying-" + fixture.id) else { return }
        XCTAssertEqual(copyingEditorDisplaySelection(app), displaySelection,
                       "Bật/tắt Chữ mờ phải giữ lựa chọn font và cỡ chữ của " + fixture.id)
        assertTyped(fixture.typed, editor: editor)

        guard let previous = unique(app.webViews.firstMatch.buttons.matching(NSPredicate(format: "label == %@", "Đoạn trước")),
                                    fixture.id + "-previous", app: app),
              let next = unique(app.webViews.firstMatch.buttons.matching(NSPredicate(format: "label == %@", "Đoạn sau")),
                                fixture.id + "-next", app: app) else { return }
        XCTAssertFalse(previous.isEnabled)
        XCTAssertEqual(next.isEnabled, fixture.titles.count > 1)
        if fixture.titles.count > 1 {
            tapVisible(next, app: app)
            XCTAssertTrue(counterMatches(1, fixture: fixture, app: app),
                          "Đoạn sau phải chuyển sang mục thứ hai thực")
            XCTAssertTrue(previous.isEnabled)
            tapVisible(previous, app: app)
            XCTAssertTrue(counterMatches(0, fixture: fixture, app: app),
                          "Đoạn trước phải trở về mục đầu thực")
            XCTAssertFalse(previous.isEnabled)
            guard selectReference(fixture.titles.count - 1, from: 0, fixture: fixture, app: app) else { return }
        }
        XCTAssertFalse(next.isEnabled)
        assertReference(fixture.lastAnchor, app: app)
        assertTyped(fixture.typed, editor: editor)
        evidence("copying-" + fixture.id + "-last-reference-prefix-retained", app: app)
        XCTAssertEqual(previous.isEnabled, fixture.titles.count > 1)
        if fixture.titles.count > 1 {
            guard selectReference(0, from: fixture.titles.count - 1, fixture: fixture, app: app) else { return }
        }
        XCTAssertFalse(previous.isEnabled)
        assertReference(fixture.firstAnchor, app: app)
        assertTyped(fixture.typed, editor: editor)
        guard let options = unique(app.webViews.firstMatch.buttons.matching(NSPredicate(format: "label == %@", "Tùy chọn và bản đã lưu")),
                                   fixture.id + "-options", app: app) else { return }
        tapVisible(options, app: app)
        let internalChoice = app.webViews.firstMatch.otherElements.matching(NSPredicate(format: "label == %@ AND value == %@", "Đoạn", "1 / \(fixture.internalBlocks)"))
        waitUntil("TOC không được đổi block nội bộ đang chép") { internalChoice.count == 1 }
        guard let close = unique(app.webViews.firstMatch.buttons.matching(NSPredicate(format: "label == %@", "Đóng tùy chọn")),
                                 fixture.id + "-options-close", app: app) else { return }
        tapVisible(close, app: app)
        assertTyped(fixture.typed, editor: editor)
        evidence("copying-" + fixture.id + "-first-reference-final", app: app)
    }

    @MainActor
    private func textTokens(_ snapshot: XCUIElementSnapshot) -> [(String, CGRect)] {
        if snapshot.elementType == .staticText {
            return snapshot.label.components(separatedBy: CharacterSet.alphanumerics.inverted)
                .filter { !$0.isEmpty }.map { ($0, snapshot.frame) }
        }
        return snapshot.children.flatMap { textTokens($0) }
    }

    @MainActor
    private func inspectDuocSuLines(_ app: XCUIApplication) {
        guard let source = reference(app), let snapshot = try? source.snapshot() else {
            XCTFail("Không đọc được kinh Dược Sư đã format")
            return
        }
        let tokens = textTokens(snapshot)
        let title = ["KINH", "DƯỢC", "SƯ"]
        XCTAssertEqual(Array(tokens.prefix(3)).map { $0.0 }, title)
        let verse = ["Đốt", "nén", "tâm", "hương", "trước", "Phật", "đài"]
        let leading = Array(tokens.prefix(64))
        let matches = leading.indices.filter { $0 + verse.count <= leading.count &&
            Array(leading[$0..<($0 + verse.count)]).map { $0.0 } == verse }
        guard tokens.count >= 3, matches.count == 1 else {
            evidence("copying-duoc-su-unknown-line-AX", app: app)
            XCTFail("Cần đúng dòng mở đầu Dược Sư trong AX nguồn trước khi đo bố cục")
            return
        }
        let titleFrame = tokens.prefix(3).reduce(CGRect.null) { $0.union($1.1) }
        let verseFrame = leading[matches[0]..<(matches[0] + verse.count)].reduce(CGRect.null) { $0.union($1.1) }
        XCTAssertTrue(snapshot.frame.contains(titleFrame) && snapshot.frame.contains(verseFrame))
        XCTAssertLessThan(titleFrame.maxY, verseFrame.minY, "Tiêu đề và câu kệ phải thành các dòng riêng")
        XCTAssertEqual(titleFrame.midX, snapshot.frame.midX, accuracy: snapshot.frame.width * 0.08)
        XCTAssertEqual(verseFrame.midX, snapshot.frame.midX, accuracy: snapshot.frame.width * 0.08)
        let geometry = XCTAttachment(string: "source=\(snapshot.frame)\ntitle=\(titleFrame)\nverse=\(verseFrame)\nAX chỉ đo dòng/căn giữa; không suy font, bold hoặc italic.")
        geometry.name = "copying-duoc-su-native-line-geometry"
        geometry.lifetime = .keepAlways
        add(geometry)
        evidence("copying-duoc-su-formatted-lines", app: app)
    }
}

// QA bàn phím thật và bản nháp native; độc lập với audit18 và4 ca TOC.
final class NativeCopyingParagraphTests: NativeGuestUITestCase {
    @MainActor
    private func one(_ query: XCUIElementQuery, _ phase: String, app: XCUIApplication) -> XCUIElement? {
        let matches = query.allElementsBoundByIndex
        guard matches.count == 1 else {
            evidence("copying-paragraphs-ambiguous-" + phase, app: app)
            XCTFail("Cần đúng một control native cho \(phase), nhận \(matches.count)")
            return nil
        }
        return matches[0]
    }

    @MainActor
    func testNativeCopyingUpgradeRetainsExistingEmptyParagraphDraft() {
        // The workflow first writes this fixture with the old app, then installs the new app over it.
        // This verifier only opens the existing draft; it never creates, clears or types its contents.
        let app = launchGuest(retryBlankWebView: true)
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        let books = app.switches.matching(NSPredicate(format: "label == %@", "04 KINH DƯỢC SƯ 1 quyển"))
        XCTAssertTrue(books.firstMatch.waitForExistence(timeout: 45))
        let bookMatches = books.allElementsBoundByAccessibilityElement
        guard bookMatches.count == 1 else { XCTFail("Nâng cấp phải mở đúng thẻ Dược Sư thực"); return }
        XCTAssertTrue(bookMatches[0].isEnabled && bookMatches[0].isHittable)
        bookMatches[0].tap()
        let guides = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Tôi đã đọc, tiếp tục chép"))
        XCTAssertTrue(guides.firstMatch.waitForExistence(timeout: 30))
        let guideMatches = guides.allElementsBoundByAccessibilityElement
        guard guideMatches.count == 1 else { XCTFail("Nâng cấp phải xác nhận đúng hướng dẫn thực"); return }
        XCTAssertTrue(guideMatches[0].isEnabled && guideMatches[0].isHittable)
        guideMatches[0].tap()
        let editors = app.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn")).allElementsBoundByAccessibilityElement
        guard editors.count == 1, let snapshot = try? editors[0].snapshot(),
              snapshot.elementType == .textView, snapshot.label == "Tự gõ bản chép của bạn",
              let value = snapshot.value as? String else {
            XCTFail("Nâng cấp phải đọc được editor và nháp cũ thực")
            return
        }
        // Old baseline AX after Done (CA3EE779-E033-458C-AACB-E71C4BFA9DB6.txt) already
        // presents uppercase canonical display plus an extra structural paragraph LF.
        // Only the host Filesystem oracle compares raw "Nam\n\nmo Phat\n\n" (14 bytes, 4 LFs).
        let expectedPresentation = "NAM\n\nMO PHAT\n\n\n"
        XCTAssertEqual(value, expectedPresentation, "Bản nâng cấp phải giữ đúng cách AX trình bày nháp ở bản cũ")
        XCTAssertTrue(snapshot.isEnabled && editors[0].isHittable)
        XCTAssertFalse(app.keyboards.firstMatch.exists, "Đọc nháp sau nâng cấp không cần mở bàn phím hoặc gõ lại")
        evidence("copying-upgrade-existing-four-newlines-read-only", app: app)
    }

    @MainActor
    func testNativeCopyingPreservesEmptyParagraphsInDurableDraft() {
        let app = launchGuest()
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
        deferStartupNotificationPrompt(app, timeout: 7)
        let books = app.switches.matching(NSPredicate(format: "label == %@", "04 KINH DƯỢC SƯ 1 quyển"))
        waitUntil("Thẻ Dược Sư thực phải sẵn sàng", timeout: 45) {
            books.count == 1 && books.element.isEnabled
        }
        guard let book = one(books, "book", app: app) else { return }
        tap(book, app: app)
        let guides = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Tôi đã đọc, tiếp tục chép"))
        waitUntil("Hướng dẫn thực phải sẵn sàng", timeout: 30) {
            guides.count == 1 && guides.element.isEnabled
        }
        guard let guide = one(guides, "guide", app: app) else { return }
        tap(guide, app: app)
        guard let ghost = one(app.switches.matching(NSPredicate(format: "label == %@", "Chữ mờ")),
                              "ghost", app: app) else { return }
        XCTAssertEqual(ghost.value as? String, "0", "Profile mới phải giữ chữ mờ tắt")
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        guard assertNativeCopyingContinuousDefault(app, phase: "copying-paragraphs", closeTools: true) else { return }
        guard let editor = one(app.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn")),
                               "editor", app: app) else { return }
        tap(editor, app: app)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        let keyboardFrame = app.keyboards.firstMatch.frame
        let visibleEditor = editor.frame.intersection(app.frame)
        XCTAssertGreaterThan(visibleEditor.width, 0)
        XCTAssertGreaterThan(min(visibleEditor.maxY, keyboardFrame.minY) - visibleEditor.minY, 0,
                             "Phải có vùng editor thực phía trên bàn phím")
        // Gửi Return thật qua XCTest; không dán, inject state hay đổi chữ nguồn.
        editor.typeText("Nam\n\nmo Phat\n\n")
        XCTAssertTrue(app.keyboards.firstMatch.exists)
        XCTAssertEqual(ghost.value as? String, "0")
        evidence("copying-paragraphs-after-native-returns", app: app)
        let doneQuery = app.toolbars.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Xong", "Hoàn tất"] as NSArray))
        guard let done = one(doneQuery, "keyboard-done", app: app) else { return }
        XCTAssertTrue(done.isHittable)
        done.tap()
        waitUntil("Done thực phải đóng bàn phím") { !app.keyboards.firstMatch.exists }
        evidence("copying-paragraphs-after-native-done", app: app)
        // Oracle raw nằm ở host verifier:2 slot Filesystem/checksum/highest sequence.
    }
}

// QA riêng của bản sửa tự cách từ/dòng và bố cục Chữ thường đã duyệt.
// Mỗi trang dưới đây là chiều cao giấy thật khi bàn phím mở, không phải block nguồn.
final class NativeCopyingThreePageTests: NativeGuestUITestCase {
    private struct Word: Decodable { let input: String; let end: Int }
    private struct Block: Decodable {
        let block: Int
        let words: [Word]
        let canonical: String
        let ghost: String
        let typedGhost: String
        let resumeWord: Word?
        let normalLines: [String]
        let normal: String
    }
    private struct Fixture: Decodable { let sourceVersion: String; let blocks: [Block] }
    private let fixtureBase64 = "eyJraW5kIjoiZXhwZWN0ZWQtdGVzdGVyLW93bmVkLWZpeHR1cmUtbm90LWFwcC1kYXRhIiwic3V0cmFJZCI6ImRpYS10YW5nIiwic291cmNlVmVyc2lvbiI6IndvcmQtcmV2Mi00MDBhYTI4ZTYwNmY3NDI3ODY0OSIsImNoYXB0ZXIiOjEsImJsb2NrQ291bnRzIjpbNDIsOCwxMCwyMSw4LDIxLDExLDE4LDgsMTEsNiwyMywyM10sInNvdXJjZVNIQTI1NiI6IjY1ZTFkMWViNDdlMDVjYmQ4YTkzYjZkZmY0YzkyY2U5ZWI2YTMyNDAyYjRlYTM4ZTg5OWZkZmZkZTE0YjU2MzYiLCJibG9ja3MiOlt7ImJsb2NrIjowLCJ3b3JkcyI6W3siaW5wdXQiOiJ0aW5oIiwiZW5kIjo1fSx7ImlucHV0Ijoia2hhdSIsImVuZCI6MTB9LHsiaW5wdXQiOiJuZ2hpZXAiLCJlbmQiOjE3fSx7ImlucHV0IjoiY2hvbiIsImVuZCI6MjJ9LHsiaW5wdXQiOiJuZ29uIiwiZW5kIjoyOH0seyJpbnB1dCI6InR1IiwiZW5kIjozMX0seyJpbnB1dCI6InJpIiwiZW5kIjozNH0seyJpbnB1dCI6InR1IiwiZW5kIjozN30seyJpbnB1dCI6InJpIiwiZW5kIjo0MX0seyJpbnB1dCI6Im1hIiwiZW5kIjo0NH0seyJpbnB1dCI6ImhhIiwiZW5kIjo0N30seyJpbnB1dCI6InR1IiwiZW5kIjo1MH0seyJpbnB1dCI6InJpIiwiZW5kIjo1M30seyJpbnB1dCI6InR1IiwiZW5kIjo1Nn0seyJpbnB1dCI6InR1IiwiZW5kIjo1OX0seyJpbnB1dCI6InJpIiwiZW5kIjo2M30seyJpbnB1dCI6InRhIiwiZW5kIjo2Nn0seyJpbnB1dCI6ImJhIiwiZW5kIjo2OX0seyJpbnB1dCI6ImhhIiwiZW5kIjo3NH0seyJpbnB1dCI6InRpbmgiLCJlbmQiOjc5fSx7ImlucHV0IjoidGFtIiwiZW5kIjo4M30seyJpbnB1dCI6Im5naGllcCIsImVuZCI6OTB9LHsiaW5wdXQiOiJjaGFuIiwiZW5kIjo5NX0seyJpbnB1dCI6Im5nb24iLCJlbmQiOjEwMX0seyJpbnB1dCI6ImFuIiwiZW5kIjoxMDR9LHsiaW5wdXQiOiJ0YSIsImVuZCI6MTA3fSx7ImlucHV0IjoicGhhIiwiZW5kIjoxMTF9LHsiaW5wdXQiOiJiYSIsImVuZCI6MTE0fSx7ImlucHV0IjoicGhhIiwiZW5kIjoxMTl9LHsiaW5wdXQiOiJ0cnVhdCIsImVuZCI6MTI1fSx7ImlucHV0IjoiZGEiLCJlbmQiOjEyOH0seyJpbnB1dCI6InRhIiwiZW5kIjoxMzF9LHsiaW5wdXQiOiJwaGEiLCJlbmQiOjEzNn0seyJpbnB1dCI6ImRhdCIsImVuZCI6MTQwfSx7ImlucHV0IjoibWEiLCJlbmQiOjE0M30seyJpbnB1dCI6InRhIiwiZW5kIjoxNDZ9LHsiaW5wdXQiOiJwaGEiLCJlbmQiOjE1MX0seyJpbnB1dCI6ImJhIiwiZW5kIjoxNTR9LHsiaW5wdXQiOiJwaGEiLCJlbmQiOjE1OH0seyJpbnB1dCI6InRydWF0IiwiZW5kIjoxNjR9LHsiaW5wdXQiOiJkbyIsImVuZCI6MTY3fSx7ImlucHV0IjoiaGFtIiwiZW5kIjoxNzN9LHsiaW5wdXQiOiJ0aW5oIiwiZW5kIjoxNzh9LHsiaW5wdXQiOiJwaGFwIiwiZW5kIjoxODN9LHsiaW5wdXQiOiJnaW9pIiwiZW5kIjoxODh9LHsiaW5wdXQiOiJjaGFuIiwiZW5kIjoxOTN9LHsiaW5wdXQiOiJuZ29uIiwiZW5kIjoxOTl9LHsiaW5wdXQiOiJhbiIsImVuZCI6MjAyfSx7ImlucHV0IjoibGFtIiwiZW5kIjoyMDd9LHsiaW5wdXQiOiJ0b2EiLCJlbmQiOjIxMX0seyJpbnB1dCI6ImhhIiwiZW5kIjoyMTV9LHsiaW5wdXQiOiJhbiIsImVuZCI6MjE4fSx7ImlucHV0IjoidGhvIiwiZW5kIjoyMjJ9LHsiaW5wdXQiOiJkaWEiLCJlbmQiOjIyNn0seyJpbnB1dCI6ImNoYW4iLCJlbmQiOjIzMX0seyJpbnB1dCI6Im5nb24iLCJlbmQiOjIzN30seyJpbnB1dCI6Im5hbSIsImVuZCI6MjQxfSx7ImlucHV0IjoibW8iLCJlbmQiOjI0NH0seyJpbnB1dCI6InRhbSIsImVuZCI6MjQ4fSx7ImlucHV0IjoibWFuIiwiZW5kIjoyNTJ9LHsiaW5wdXQiOiJkYSIsImVuZCI6MjU1fSx7ImlucHV0IjoibW90IiwiZW5kIjoyNTl9LHsiaW5wdXQiOiJkYSIsImVuZCI6MjYyfSx7ImlucHV0IjoibmFtIiwiZW5kIjoyNjh9LHsiaW5wdXQiOiJhbiIsImVuZCI6MjcxfSx7ImlucHV0IjoiZG8iLCJlbmQiOjI3NH0seyJpbnB1dCI6InJvIiwiZW5kIjoyNzd9LHsiaW5wdXQiOiJkbyIsImVuZCI6MjgwfSx7ImlucHV0Ijoicm8iLCJlbmQiOjI4NH0seyJpbnB1dCI6ImRpYSIsImVuZCI6Mjg4fSx7ImlucHV0IjoidnkiLCJlbmQiOjI5Mn0seyJpbnB1dCI6InRhIiwiZW5kIjoyOTV9LHsiaW5wdXQiOiJiYSIsImVuZCI6Mjk4fSx7ImlucHV0IjoiaGEiLCJlbmQiOjMwM30seyJpbnB1dCI6InBobyIsImVuZCI6MzA3fSx7ImlucHV0IjoiY3VuZyIsImVuZCI6MzEyfSx7ImlucHV0IjoiZHVvbmciLCJlbmQiOjMxOH0seyJpbnB1dCI6ImNoYW4iLCJlbmQiOjMyM30seyJpbnB1dCI6Im5nb24iLCJlbmQiOjMyOX0seyJpbnB1dCI6ImFuIiwiZW5kIjozMzN9LHsiaW5wdXQiOiJuZ2EiLCJlbmQiOjMzN30seyJpbnB1dCI6Im5nYSIsImVuZCI6MzQxfSx7ImlucHV0IjoibmFuZyIsImVuZCI6MzQ2fSx7ImlucHV0IjoidGFtIiwiZW5kIjozNTB9LHsiaW5wdXQiOiJiYSIsImVuZCI6MzUzfSx7ImlucHV0IjoicGhhIiwiZW5kIjozNTd9LHsiaW5wdXQiOiJwaGlldCIsImVuZCI6MzYzfSx7ImlucHV0IjoibmhhdCIsImVuZCI6MzY4fSx7ImlucHV0IjoicmEiLCJlbmQiOjM3MX0seyJpbnB1dCI6ImhvbmciLCJlbmQiOjM3N30seyJpbnB1dCI6ImNodSIsImVuZCI6MzgxfSx7ImlucHV0IjoiZGFpIiwiZW5kIjozODV9LHsiaW5wdXQiOiJiaSIsImVuZCI6Mzg5fSx7ImlucHV0IjoibmFtIiwiZW5kIjozOTN9LHsiaW5wdXQiOiJtbyIsImVuZCI6Mzk2fSx7ImlucHV0IjoiZGFpIiwiZW5kIjo0MDB9LHsiaW5wdXQiOiJiaSIsImVuZCI6NDAzfSx7ImlucHV0IjoiaG9pIiwiZW5kIjo0MDd9LHsiaW5wdXQiOiJ0aHVvbmciLCJlbmQiOjQxNH0seyJpbnB1dCI6InBoYXQiLCJlbmQiOjQxOX0seyJpbnB1dCI6ImJvIiwiZW5kIjo0MjJ9LHsiaW5wdXQiOiJ0YXQiLCJlbmQiOjQyN30seyJpbnB1dCI6InRoaWVuIiwiZW5kIjo0MzN9LHsiaW5wdXQiOiJ0aHUiLCJlbmQiOjQzN30seyJpbnB1dCI6InRoaWVuIiwiZW5kIjo0NDN9LHsiaW5wdXQiOiJuaGFuIiwiZW5kIjo0NDh9LHsiaW5wdXQiOiJ2byIsImVuZCI6NDUxfSx7ImlucHV0IjoibmdhaSIsImVuZCI6NDU2fSx7ImlucHV0IjoiZGFpIiwiZW5kIjo0NjB9LHsiaW5wdXQiOiJiaSIsImVuZCI6NDYzfSx7ImlucHV0IjoidGFtIiwiZW5kIjo0Njd9LHsiaW5wdXQiOiJkYSIsImVuZCI6NDcwfSx7ImlucHV0IjoibGEiLCJlbmQiOjQ3M31dLCJjYW5vbmljYWwiOiJU4buKTkggS0jhuqhVIE5HSEnhu4ZQIENIxqBOIE5Hw5ROXG4gVHUgcuG7iyB0dSBy4buLLCBtYSBoYSB0dSBy4buLIHR1IHR1IHLhu4ssIHRhIGLDoCBoYS5cbiBU4buKTkggVEFNIE5HSEnhu4ZQIENIw4JOIE5Hw5ROXG4gw4FuIHRhIHBo4bqhIGLDoCBwaOG6oSwgdHJ14bqtdCDEkcOgIHRhIHBo4bqhLCDEkeG6oXQgbeG6oSB0YSBwaOG6oSwgYsOgIHBo4bqhIHRydeG6rXQgxJHhu5kgaMOhbS5cbiBU4buKTkggUEjDgVAgR0nhu5pJIENIw4JOIE5Hw5ROXG4gw4FuIGxhbSwgdMOzYSBoYVxuIEFOIFRI4buUIMSQ4buKQSBDSMOCTiBOR8OUTlxuIE5hbSBtw7QgdGFtIG3Do24gxJFhIG3hu5l0IMSRw6AgbuG6q20sXG4gw6FuIMSR4buZIHLDtCDEkeG7mSByw7QsIMSR4buLYSB24bu3LCB0YSBiw6AgaGEuXG4gUEjhu5QgQ8OaTkcgRMav4bucTkcgQ0jDgk4gTkfDlE5cbiDDgW4sIG5nYSBuZ2EgbuG6tW5nIHRhbSBiw6AgcGjhuqEgcGhp4buHdCBuaOG6rXQgcmEgaOG7k25nXG4gQ0jDmiDEkOG6oEkgQklcbiBOQU0gTcOUIMSQ4bqgSSBCSSBI4buYSSBUSMav4buiTkcgUEjhuqxUIELhu5IgVMOBVFxuIFRoacOqbiBUaOG7pyBUaGnDqm4gTmjDo24gVsO0IE5n4bqhaSDEkOG6oWkgQmkgVMOibSDEkMOgIExhIE5pIiwiZ2hvc3QiOiJU4buKTkggS0jhuqhVIE5HSEnhu4ZQIENIxqBOIE5Hw5ROXG4gVHUgcuG7iyB0dSBy4buLLCBtYSBoYSB0dSBy4buLIHR1IHR1IHLhu4ssIHRhIGLDoCBoYS5cbiBU4buKTkggVEFNIE5HSEnhu4ZQIENIw4JOIE5Hw5ROXG4gw4FuIHRhIHBo4bqhIGLDoCBwaOG6oSwgdHJ14bqtdCDEkcOgIHRhIHBo4bqhLCDEkeG6oXQgbeG6oSB0YSBwaOG6oSwgYsOgIHBo4bqhIHRydeG6rXQgxJHhu5kgaMOhbS5cbiBU4buKTkggUEjDgVAgR0nhu5pJIENIw4JOIE5Hw5ROXG4gw4FuIGxhbSwgdMOzYSBoYVxuIEFOIFRI4buUIMSQ4buKQSBDSMOCTiBOR8OUTlxuIE5hbSBtw7QgdGFtIG3Do24gxJFhIG3hu5l0IMSRw6AgbuG6q20sXG4gw6FuIMSR4buZIHLDtCDEkeG7mSByw7QsIMSR4buLYSB24bu3LCB0YSBiw6AgaGEuXG4gUEjhu5QgQ8OaTkcgRMav4bucTkcgQ0jDgk4gTkfDlE5cbiDDgW4sIG5nYSBuZ2EgbuG6tW5nIHRhbSBiw6AgcGjhuqEgcGhp4buHdCBuaOG6rXQgcmEgaOG7k25nXG4gQ0jDmiDEkOG6oEkgQklcbiBOQU0gTcOUIMSQ4bqgSSBCSSBI4buYSSBUSMav4buiTkcgUEjhuqxUIELhu5IgVMOBVFxuIFRoacOqbiBUaOG7pyBUaGnDqm4gTmjDo24gVsO0IE5n4bqhaSDEkOG6oWkgQmkgVMOibSDEkMOgIExhICIsInR5cGVkR2hvc3QiOiJU4buKTkggS0jhuqhVIE5HSEnhu4ZQIENIxqBOIE5Hw5ROXG4gVHUgcuG7iyB0dSBy4buLLCBtYSBoYSB0dSBy4buLIHR1IHR1IHLhu4ssIHRhIGLDoCBoYS5cbiBU4buKTkggVEFNIE5HSEnhu4ZQIENIw4JOIE5Hw5ROXG4gw4FuIHRhIHBo4bqhIGLDoCBwaOG6oSwgdHJ14bqtdCDEkcOgIHRhIHBo4bqhLCDEkeG6oXQgbeG6oSB0YSBwaOG6oSwgYsOgIHBo4bqhIHRydeG6rXQgxJHhu5kgaMOhbS5cbiBU4buKTkggUEjDgVAgR0nhu5pJIENIw4JOIE5Hw5ROXG4gw4FuIGxhbSwgdMOzYSBoYVxuIEFOIFRI4buUIMSQ4buKQSBDSMOCTiBOR8OUTlxuIE5hbSBtw7QgdGFtIG3Do24gxJFhIG3hu5l0IMSRw6AgbuG6q20sXG4gw6FuIMSR4buZIHLDtCDEkeG7mSByw7QsIMSR4buLYSB24bu3LCB0YSBiw6AgaGEuXG4gUEjhu5QgQ8OaTkcgRMav4bucTkcgQ0jDgk4gTkfDlE5cbiDDgW4sIG5nYSBuZ2EgbuG6tW5nIHRhbSBiw6AgcGjhuqEgcGhp4buHdCBuaOG6rXQgcmEgaOG7k25nXG4gQ0jDmiDEkOG6oEkgQklcbiBOQU0gTcOUIMSQ4bqgSSBCSSBI4buYSSBUSMav4buiTkcgUEjhuqxUIELhu5IgVMOBVFxuIFRoacOqbiBUaOG7pyBUaGnDqm4gTmjDo24gVsO0IE5n4bqhaSDEkOG6oWkgQmkgVMOibSDEkMOgIExhICIsIm5vcm1hbExpbmVzIjpbInRpbmgga2hhdSBuZ2hpZXAgY2hvbiBuZ29uXG4iLCJ0dSByaSB0dSByaSwgbWEgaGEgdHUgcmkgdHUgdHUgcmksIHRhIGJhIGhhLlxuIiwidGluaCB0YW0gbmdoaWVwIGNoYW4gbmdvblxuIiwiYW4gdGEgcGhhIGJhIHBoYSwgdHJ1YXQgZGEgdGEgcGhhLCBkYXQgbWEgdGEgcGhhLCBiYSBwaGEgdHJ1YXQgZG8gaGFtLlxuIiwidGluaCBwaGFwIGdpb2kgY2hhbiBuZ29uXG4iLCJhbiBsYW0sIHRvYSBoYVxuIiwiYW4gdGhvIGRpYSBjaGFuIG5nb25cbiIsIm5hbSBtbyB0YW0gbWFuIGRhIG1vdCBkYSBuYW0sXG4iLCJhbiBkbyBybyBkbyBybywgZGlhIHZ5LCB0YSBiYSBoYS5cbiIsInBobyBjdW5nIGR1b25nIGNoYW4gbmdvblxuIiwiYW4sIG5nYSBuZ2EgbmFuZyB0YW0gYmEgcGhhIHBoaWV0IG5oYXQgcmEgaG9uZ1xuIiwiY2h1IGRhaSBiaVxuIiwibmFtIG1vIGRhaSBiaSBob2kgdGh1b25nIHBoYXQgYm8gdGF0XG4iLCJ0aGllbiB0aHUgdGhpZW4gbmhhbiB2byBuZ2FpIGRhaSBiaSB0YW0gZGEgbGFcbiIsIlxuR2hpIENIVSB0dSBEb1xuXG4iXSwibm9ybWFsIjoidGluaCBraGF1IG5naGllcCBjaG9uIG5nb25cbnR1IHJpIHR1IHJpLCBtYSBoYSB0dSByaSB0dSB0dSByaSwgdGEgYmEgaGEuXG50aW5oIHRhbSBuZ2hpZXAgY2hhbiBuZ29uXG5hbiB0YSBwaGEgYmEgcGhhLCB0cnVhdCBkYSB0YSBwaGEsIGRhdCBtYSB0YSBwaGEsIGJhIHBoYSB0cnVhdCBkbyBoYW0uXG50aW5oIHBoYXAgZ2lvaSBjaGFuIG5nb25cbmFuIGxhbSwgdG9hIGhhXG5hbiB0aG8gZGlhIGNoYW4gbmdvblxubmFtIG1vIHRhbSBtYW4gZGEgbW90IGRhIG5hbSxcbmFuIGRvIHJvIGRvIHJvLCBkaWEgdnksIHRhIGJhIGhhLlxucGhvIGN1bmcgZHVvbmcgY2hhbiBuZ29uXG5hbiwgbmdhIG5nYSBuYW5nIHRhbSBiYSBwaGEgcGhpZXQgbmhhdCByYSBob25nXG5jaHUgZGFpIGJpXG5uYW0gbW8gZGFpIGJpIGhvaSB0aHVvbmcgcGhhdCBibyB0YXRcbnRoaWVuIHRodSB0aGllbiBuaGFuIHZvIG5nYWkgZGFpIGJpIHRhbSBkYSBsYVxuXG5HaGkgQ0hVIHR1IERvXG5cbiIsInNvdXJjZUxpbmVzIjpbeyJ0ZXh0IjoiVOG7ik5IIEtI4bqoVSBOR0hJ4buGUCBDSMagTiBOR8OUTiIsImJvbGQiOnRydWUsImFsaWduIjoiY2VudGVyIiwibGluZSI6MH0seyJ0ZXh0IjoiVHUgcuG7iyB0dSBy4buLLCBtYSBoYSB0dSBy4buLIHR1IHR1IHLhu4ssIHRhIGLDoCBoYS4iLCJib2xkIjp0cnVlLCJhbGlnbiI6ImNlbnRlciIsImxpbmUiOjF9LHsidGV4dCI6IlThu4pOSCBUQU0gTkdISeG7hlAgQ0jDgk4gTkfDlE4iLCJib2xkIjp0cnVlLCJhbGlnbiI6ImNlbnRlciIsImxpbmUiOjJ9LHsidGV4dCI6IsOBbiB0YSBwaOG6oSBiw6AgcGjhuqEsIHRydeG6rXQgxJHDoCB0YSBwaOG6oSwgxJHhuqF0IG3huqEgdGEgcGjhuqEsIGLDoCBwaOG6oSB0cnXhuq10IMSR4buZIGjDoW0uIiwiYm9sZCI6dHJ1ZSwiYWxpZ24iOiJjZW50ZXIiLCJsaW5lIjozfSx7InRleHQiOiJU4buKTkggUEjDgVAgR0nhu5pJIENIw4JOIE5Hw5ROIiwiYm9sZCI6dHJ1ZSwiYWxpZ24iOiJjZW50ZXIiLCJsaW5lIjo0fSx7InRleHQiOiLDgW4gbGFtLCB0w7NhIGhhIiwiYm9sZCI6dHJ1ZSwiYWxpZ24iOiJjZW50ZXIiLCJsaW5lIjo1fSx7InRleHQiOiJBTiBUSOG7lCDEkOG7ikEgQ0jDgk4gTkfDlE4iLCJib2xkIjp0cnVlLCJhbGlnbiI6ImNlbnRlciIsImxpbmUiOjZ9LHsidGV4dCI6Ik5hbSBtw7QgdGFtIG3Do24gxJFhIG3hu5l0IMSRw6AgbuG6q20sIiwiYm9sZCI6dHJ1ZSwiYWxpZ24iOiJjZW50ZXIiLCJsaW5lIjo3fSx7InRleHQiOiLDoW4gxJHhu5kgcsO0IMSR4buZIHLDtCwgxJHhu4thIHbhu7csIHRhIGLDoCBoYS4iLCJib2xkIjp0cnVlLCJhbGlnbiI6ImNlbnRlciIsImxpbmUiOjh9LHsidGV4dCI6IlBI4buUIEPDmk5HIETGr+G7nE5HIENIw4JOIE5Hw5ROIiwiYm9sZCI6dHJ1ZSwiYWxpZ24iOiJjZW50ZXIiLCJsaW5lIjo5fSx7InRleHQiOiLDgW4sIG5nYSBuZ2EgbuG6tW5nIHRhbSBiw6AgcGjhuqEgcGhp4buHdCBuaOG6rXQgcmEgaOG7k25nIiwiYm9sZCI6dHJ1ZSwiYWxpZ24iOiJjZW50ZXIiLCJsaW5lIjoxMH0seyJ0ZXh0IjoiQ0jDmiDEkOG6oEkgQkkiLCJib2xkIjp0cnVlLCJhbGlnbiI6ImNlbnRlciIsImxpbmUiOjExfSx7InRleHQiOiJOQU0gTcOUIMSQ4bqgSSBCSSBI4buYSSBUSMav4buiTkcgUEjhuqxUIELhu5IgVMOBVCIsImJvbGQiOnRydWUsImFsaWduIjoiY2VudGVyIiwibGluZSI6MTN9LHsidGV4dCI6IlRoacOqbiBUaOG7pyBUaGnDqm4gTmjDo24gVsO0IE5n4bqhaSDEkOG6oWkgQmkgVMOibSDEkMOgIExhIE5pIiwiYm9sZCI6dHJ1ZSwiYWxpZ24iOiJjZW50ZXIiLCJsaW5lIjoxNH1dfSx7ImJsb2NrIjoyLCJ3b3JkcyI6W3siaW5wdXQiOiJuYW0iLCJlbmQiOjR9LHsiaW5wdXQiOiJtbyIsImVuZCI6N30seyJpbnB1dCI6ImhhYyIsImVuZCI6MTF9LHsiaW5wdXQiOiJyYSIsImVuZCI6MTR9LHsiaW5wdXQiOiJkYXQiLCJlbmQiOjE4fSx7ImlucHV0IjoibmEiLCJlbmQiOjIxfSx7ImlucHV0IjoiZGEiLCJlbmQiOjI0fSx7ImlucHV0IjoicmEiLCJlbmQiOjI3fSx7ImlucHV0IjoiZGEiLCJlbmQiOjMwfSx7ImlucHV0IjoiZGEiLCJlbmQiOjM0fSx7ImlucHV0IjoibmFtIiwiZW5kIjozOH0seyJpbnB1dCI6Im1vIiwiZW5kIjo0MX0seyJpbnB1dCI6ImEiLCJlbmQiOjQzfSx7ImlucHV0IjoicmkiLCJlbmQiOjQ2fSx7ImlucHV0IjoiZGEiLCJlbmQiOjUwfSx7ImlucHV0IjoiYmEiLCJlbmQiOjUzfSx7ImlucHV0IjoibG8iLCJlbmQiOjU2fSx7ImlucHV0IjoieWV0IiwiZW5kIjo2MH0seyJpbnB1dCI6ImRlIiwiZW5kIjo2NH0seyJpbnB1dCI6InRodW9jIiwiZW5kIjo3MH0seyJpbnB1dCI6ImJhdCIsImVuZCI6NzR9LHsiaW5wdXQiOiJyYSIsImVuZCI6Nzd9LHsiaW5wdXQiOiJkYSIsImVuZCI6ODF9LHsiaW5wdXQiOiJibyIsImVuZCI6ODR9LHsiaW5wdXQiOiJkZSIsImVuZCI6ODd9LHsiaW5wdXQiOiJ0YXQiLCJlbmQiOjkxfSx7ImlucHV0IjoiZG9hIiwiZW5kIjo5NX0seyJpbnB1dCI6ImJhIiwiZW5kIjo5OH0seyJpbnB1dCI6ImRhIiwiZW5kIjoxMDJ9LHsiaW5wdXQiOiJtYSIsImVuZCI6MTA1fSx7ImlucHV0IjoiaGEiLCJlbmQiOjEwOH0seyJpbnB1dCI6InRhdCIsImVuZCI6MTEyfSx7ImlucHV0IjoiZG9hIiwiZW5kIjoxMTZ9LHsiaW5wdXQiOiJiYSIsImVuZCI6MTE5fSx7ImlucHV0IjoiZGEiLCJlbmQiOjEyM30seyJpbnB1dCI6Im1hIiwiZW5kIjoxMjZ9LHsiaW5wdXQiOiJoYSIsImVuZCI6MTI5fSx7ImlucHV0IjoiY2EiLCJlbmQiOjEzMn0seyJpbnB1dCI6ImxvIiwiZW5kIjoxMzV9LHsiaW5wdXQiOiJuaSIsImVuZCI6MTM4fSx7ImlucHV0IjoiY2EiLCJlbmQiOjE0MX0seyJpbnB1dCI6ImRhIiwiZW5kIjoxNDV9LHsiaW5wdXQiOiJhbiIsImVuZCI6MTQ4fSx7ImlucHV0IjoidGF0IiwiZW5kIjoxNTJ9LHsiaW5wdXQiOiJiYW4iLCJlbmQiOjE1Nn0seyJpbnB1dCI6InJhIiwiZW5kIjoxNTl9LHsiaW5wdXQiOiJwaGF0IiwiZW5kIjoxNjR9LHsiaW5wdXQiOiJkdWUiLCJlbmQiOjE2OX0seyJpbnB1dCI6InNvIiwiZW5kIjoxNzJ9LHsiaW5wdXQiOiJkYXQiLCJlbmQiOjE3Nn0seyJpbnB1dCI6Im5hIiwiZW5kIjoxNzl9LHsiaW5wdXQiOiJkYSIsImVuZCI6MTgyfSx7ImlucHV0IjoidG9hIiwiZW5kIjoxODd9LHsiaW5wdXQiOiJuYW0iLCJlbmQiOjE5MX0seyJpbnB1dCI6Im1vIiwiZW5kIjoxOTR9LHsiaW5wdXQiOiJ0YXQiLCJlbmQiOjE5OH0seyJpbnB1dCI6ImtpZXQiLCJlbmQiOjIwM30seyJpbnB1dCI6ImxhdCIsImVuZCI6MjA3fSx7ImlucHV0IjoiZG9hIiwiZW5kIjoyMTJ9LHsiaW5wdXQiOiJ5IiwiZW5kIjoyMTR9LHsiaW5wdXQiOiJtb25nIiwiZW5kIjoyMTl9LHsiaW5wdXQiOiJhIiwiZW5kIjoyMjF9LHsiaW5wdXQiOiJyaSIsImVuZCI6MjI0fSx7ImlucHV0IjoiZGEiLCJlbmQiOjIyOH0seyJpbnB1dCI6ImJhIiwiZW5kIjoyMzF9LHsiaW5wdXQiOiJsbyIsImVuZCI6MjM0fSx7ImlucHV0Ijoia2lldCIsImVuZCI6MjM5fSx7ImlucHV0IjoiZGUiLCJlbmQiOjI0M30seyJpbnB1dCI6InRoYXQiLCJlbmQiOjI0OH0seyJpbnB1dCI6InBoYXQiLCJlbmQiOjI1M30seyJpbnB1dCI6InJhIiwiZW5kIjoyNTZ9LHsiaW5wdXQiOiJsYW5nIiwiZW5kIjoyNjF9LHsiaW5wdXQiOiJkYSIsImVuZCI6MjY0fSx7ImlucHV0IjoiYmEiLCJlbmQiOjI2OH0seyJpbnB1dCI6Im5hbSIsImVuZCI6MjcyfSx7ImlucHV0IjoibW8iLCJlbmQiOjI3NX0seyJpbnB1dCI6Im5hIiwiZW5kIjoyNzh9LHsiaW5wdXQiOiJyYSIsImVuZCI6MjgxfSx7ImlucHV0IjoiY2FuIiwiZW5kIjoyODV9LHsiaW5wdXQiOiJ0cmkiLCJlbmQiOjI4OX0seyJpbnB1dCI6ImhlIiwiZW5kIjoyOTJ9LHsiaW5wdXQiOiJyaSIsImVuZCI6Mjk2fSx7ImlucHV0IjoibWEiLCJlbmQiOjI5OX0seyJpbnB1dCI6ImhhIiwiZW5kIjozMDJ9LHsiaW5wdXQiOiJiYW4iLCJlbmQiOjMwNn0seyJpbnB1dCI6ImRhIiwiZW5kIjozMDl9LHsiaW5wdXQiOiJzYSIsImVuZCI6MzEyfSx7ImlucHV0IjoibWUiLCJlbmQiOjMxNn0seyJpbnB1dCI6InRhdCIsImVuZCI6MzIwfSx7ImlucHV0IjoiYmEiLCJlbmQiOjMyM30seyJpbnB1dCI6ImEiLCJlbmQiOjMyNX0seyJpbnB1dCI6InRoYSIsImVuZCI6MzI5fSx7ImlucHV0IjoiZGF1IiwiZW5kIjozMzN9LHsiaW5wdXQiOiJkdSIsImVuZCI6MzM2fSx7ImlucHV0IjoiYmFuZyIsImVuZCI6MzQyfSx7ImlucHV0IjoiYSIsImVuZCI6MzQ0fSx7ImlucHV0IjoidGhlIiwiZW5kIjozNDh9LHsiaW5wdXQiOiJkdW5nIiwiZW5kIjozNTR9LHsiaW5wdXQiOiJ0YXQiLCJlbmQiOjM1OH0seyJpbnB1dCI6ImJhIiwiZW5kIjozNjF9LHsiaW5wdXQiOiJ0YXQiLCJlbmQiOjM2NX0seyJpbnB1dCI6ImRhIiwiZW5kIjozNjl9LHsiaW5wdXQiOiJuYSIsImVuZCI6MzcyfSx7ImlucHV0IjoibWEiLCJlbmQiOjM3NX0seyJpbnB1dCI6ImJhIiwiZW5kIjozNzh9LHsiaW5wdXQiOiJ0YXQiLCJlbmQiOjM4Mn0seyJpbnB1dCI6ImRhIiwiZW5kIjozODZ9LHsiaW5wdXQiOiJuYSIsImVuZCI6Mzg5fSx7ImlucHV0IjoibWEiLCJlbmQiOjM5Mn0seyJpbnB1dCI6ImJhIiwiZW5kIjozOTV9LHsiaW5wdXQiOiJkYSIsImVuZCI6Mzk5fSx7ImlucHV0IjoibWEiLCJlbmQiOjQwMn0seyJpbnB1dCI6InBoYXQiLCJlbmQiOjQwN30seyJpbnB1dCI6ImRhdCIsImVuZCI6NDExfSx7ImlucHV0IjoiZGF1IiwiZW5kIjo0MTZ9LHsiaW5wdXQiOiJkYXQiLCJlbmQiOjQyMH0seyJpbnB1dCI6InRoaWV0IiwiZW5kIjo0MjZ9LHsiaW5wdXQiOiJ0aGEiLCJlbmQiOjQzMX0seyJpbnB1dCI6ImFuIiwiZW5kIjo0MzV9LHsiaW5wdXQiOiJhIiwiZW5kIjo0Mzd9LHsiaW5wdXQiOiJiYSIsImVuZCI6NDQwfSx7ImlucHV0IjoibG8iLCJlbmQiOjQ0M30seyJpbnB1dCI6ImhlIiwiZW5kIjo0NDd9LHsiaW5wdXQiOiJsbyIsImVuZCI6NDUwfSx7ImlucHV0IjoiY2EiLCJlbmQiOjQ1M30seyJpbnB1dCI6ImRlIiwiZW5kIjo0NTd9LHsiaW5wdXQiOiJjYSIsImVuZCI6NDYwfSx7ImlucHV0IjoicmEiLCJlbmQiOjQ2M30seyJpbnB1dCI6ImRlIiwiZW5kIjo0Njd9LHsiaW5wdXQiOiJkaSIsImVuZCI6NDcwfSx7ImlucHV0IjoiaGUiLCJlbmQiOjQ3M30seyJpbnB1dCI6InJpIiwiZW5kIjo0Nzd9LHsiaW5wdXQiOiJtYSIsImVuZCI6NDgwfSx7ImlucHV0IjoiaGEiLCJlbmQiOjQ4M30seyJpbnB1dCI6ImJvIiwiZW5kIjo0ODZ9LHsiaW5wdXQiOiJkZSIsImVuZCI6NDg5fSx7ImlucHV0IjoidGF0IiwiZW5kIjo0OTN9LHsiaW5wdXQiOiJkb2EiLCJlbmQiOjQ5OH0seyJpbnB1dCI6InRhdCIsImVuZCI6NTAyfSx7ImlucHV0IjoiYmEiLCJlbmQiOjUwNX0seyJpbnB1dCI6InRhdCIsImVuZCI6NTA5fSx7ImlucHV0IjoiYmEiLCJlbmQiOjUxM30seyJpbnB1dCI6Im1hIiwiZW5kIjo1MTZ9LHsiaW5wdXQiOiJyYSIsImVuZCI6NTE5fSx7ImlucHV0IjoibWEiLCJlbmQiOjUyMn0seyJpbnB1dCI6InJhIiwiZW5kIjo1MjZ9LHsiaW5wdXQiOiJtYSIsImVuZCI6NTI5fSx7ImlucHV0IjoiaGUiLCJlbmQiOjUzMn0seyJpbnB1dCI6Im1hIiwiZW5kIjo1MzV9LHsiaW5wdXQiOiJoZSIsImVuZCI6NTM5fSx7ImlucHV0IjoicmkiLCJlbmQiOjU0Mn0seyJpbnB1dCI6ImRhIiwiZW5kIjo1NDV9LHsiaW5wdXQiOiJkdW5nIiwiZW5kIjo1NTB9LHsiaW5wdXQiOiJjdSIsImVuZCI6NTUzfSx7ImlucHV0IjoibG8iLCJlbmQiOjU1Nn0seyJpbnB1dCI6ImN1IiwiZW5kIjo1NTl9LHsiaW5wdXQiOiJsbyIsImVuZCI6NTYyfSx7ImlucHV0IjoieWV0IiwiZW5kIjo1NjZ9XSwiY2Fub25pY2FsIjoiTmFtIG3DtCBo4bqvYyByYSDEkcOhdCBuYSDEkWEgcmEgZOG6oSBkYS4gTmFtIG3DtCBhIHLhu4sgZGEsIGLDoCBsw7QgeeG6v3QgxJHhur8sIHRoxrDhu5tjIGLDoXQgcmEgZGEsIGLhu5MgxJHhu4EgdMOhdCDEkeG7j2EgYsOgIGRhLCBtYSBoYSB0w6F0IMSR4buPYSBiw6AgZGEsIG1hIGhhIGNhIGzDtCBuaSBjYSBkYS4gw4FuIHTDoXQgYsOgbiByYSBwaOG6oXQgZHXhu4csIHPhu5EgxJHDoXQgbmEgxJHDoSB04buPYS4gTmFtIG3DtCB04bqldCBraeG6v3QgbOG6rXQgxJHhu49hLCB5IG3DtG5nIGEgcuG7iyBkYSwgYsOgIGzDtCBraeG6v3QgxJHhur8sIHRo4bqldCBwaOG6rXQgcmEgbMSDbmcgxJHDoCBiw6AuIE5hbSBtw7QgbmEgcmEgY+G6qW4gdHLDrCBo4bq/IHLhu4ssIG1hIGhhIGLDoG4gxJHDoSBzYSBt4bq/LCB0w6F0IGLDoCBhIHRoYSDEkeG6rXUgZHUgYuG6sW5nLCBhIHRo4buHIGThu7FuZywgdMOhdCBiw6AgdMOhdCDEkWEuIE5hIG1hIGLDoCB0w6F0IMSRYSwgbmEgbWEgYsOgIGTDoCwgbWEgcGjhuqF0IMSR4bqhdCDEkeG6rXUsIMSRw6F0IHRoaeG7h3QgdGhhLiDDgW4sIGEgYsOgIGzDtCBow6osIGzDtCBjYSDEkeG6vywgY2EgcmEgxJHhur8sIGRpIGjDqiBy4buLLCBtYSBoYSBi4buTIMSR4buBIHTDoXQgxJHhu49hLCB0w6F0IGLDoCB0w6F0IGLDoCwgbWEgcmEgbWEgcmEsIG1hIGjDqiBtYSBow6osIHLhu4sgxJHDoCBk4buxbmcgY3UgbMO0IGN1IGzDtCB54bq/dCBtw7RuZywgxJHhu5kiLCJnaG9zdCI6Ik5hbSBtw7QgaOG6r2MgcmEgxJHDoXQgbmEgxJFhIHJhIGThuqEgZGEuIE5hbSBtw7QgYSBy4buLIGRhLCBiw6AgbMO0IHnhur90IMSR4bq/LCB0aMaw4bubYyBiw6F0IHJhIGRhLCBi4buTIMSR4buBIHTDoXQgxJHhu49hIGLDoCBkYSwgbWEgaGEgdMOhdCDEkeG7j2EgYsOgIGRhLCBtYSBoYSBjYSBsw7QgbmkgY2EgZGEuIMOBbiB0w6F0IGLDoG4gcmEgcGjhuqF0IGR14buHLCBz4buRIMSRw6F0IG5hIMSRw6EgdOG7j2EuIE5hbSBtw7QgdOG6pXQga2nhur90IGzhuq10IMSR4buPYSwgeSBtw7RuZyBhIHLhu4sgZGEsIGLDoCBsw7Qga2nhur90IMSR4bq/LCB0aOG6pXQgcGjhuq10IHJhIGzEg25nIMSRw6AgYsOgLiBOYW0gbcO0IG5hIHJhIGPhuqluIHRyw6wgaOG6vyBy4buLLCBtYSBoYSBiw6BuIMSRw6Egc2EgbeG6vywgdMOhdCBiw6AgYSB0aGEgxJHhuq11IGR1IGLhurFuZywgYSB0aOG7hyBk4buxbmcsIHTDoXQgYsOgIHTDoXQgxJFhLiBOYSBtYSBiw6AgdMOhdCDEkWEsIG5hIG1hIGLDoCBkw6AsIG1hIHBo4bqhdCDEkeG6oXQgxJHhuq11LCDEkcOhdCB0aGnhu4d0IHRoYS4gw4FuLCBhIGLDoCBsw7QgaMOqLCBsw7QgY2EgxJHhur8sIGNhIHJhIMSR4bq/LCBkaSBow6ogcuG7iywgbWEgaGEgYuG7kyDEkeG7gSB0w6F0IMSR4buPYSwgdMOhdCBiw6AgdMOhdCBiw6AsIG1hIHJhIG1hIHJhLCBtYSBow6ogbWEgaMOqLCBy4buLIMSRw6AgZOG7sW5nIGN1IGzDtCBjdSBsw7QgeeG6v3QgbcO0bmcsICIsInR5cGVkR2hvc3QiOiJOYW0gbcO0IGjhuq9jIHJhIMSRw6F0IG5hIMSRYSByYSBk4bqhIGRhLiBOYW0gbcO0IGEgcuG7iyBkYSwgYsOgIGzDtCB54bq/dCDEkeG6vywgdGjGsOG7m2MgYsOhdCByYSBkYSwgYuG7kyDEkeG7gSB0w6F0IMSR4buPYSBiw6AgZGEsIG1hIGhhIHTDoXQgxJHhu49hIGLDoCBkYSwgbWEgaGEgY2EgbMO0IG5pIGNhIGRhLiDDgW4gdMOhdCBiw6BuIHJhIHBo4bqhdCBkdeG7hywgc+G7kSDEkcOhdCBuYSDEkcOhIHThu49hLiBOYW0gbcO0IHThuqV0IGtp4bq/dCBs4bqtdCDEkeG7j2EsIHkgbcO0bmcgYSBy4buLIGRhLCBiw6AgbMO0IGtp4bq/dCDEkeG6vywgdGjhuqV0IHBo4bqtdCByYSBsxINuZyDEkcOgIGLDoC4gTmFtIG3DtCBuYSByYSBj4bqpbiB0csOsIGjhur8gcuG7iywgbWEgaGEgYsOgbiDEkcOhIHNhIG3hur8sIHTDoXQgYsOgIGEgdGhhIMSR4bqtdSBkdSBi4bqxbmcsIGEgdGjhu4cgZOG7sW5nLCB0w6F0IGLDoCB0w6F0IMSRYS4gTmEgbWEgYsOgIHTDoXQgxJFhLCBuYSBtYSBiw6AgZMOgLCBtYSBwaOG6oXQgxJHhuqF0IMSR4bqtdSwgxJHDoXQgdGhp4buHdCB0aGEuIMOBbiwgYSBiw6AgbMO0IGjDqiwgbMO0IGNhIMSR4bq/LCBjYSByYSDEkeG6vywgZGkgaMOqIHLhu4ssIG1hIGhhIGLhu5MgxJHhu4EgdMOhdCDEkeG7j2EsIHTDoXQgYsOgIHTDoXQgYsOgLCBtYSByYSBtYSByYSwgbWEgaMOqIG1hIGjDqiwgcuG7iyDEkcOgIGThu7FuZyBjdSBsw7QgY3UgbMO0IHnhur90ICIsInJlc3VtZVdvcmQiOnsiaW5wdXQiOiJtb25nIiwiZW5kIjo1NzJ9LCJub3JtYWxMaW5lcyI6WyJuYW0gbW8gaGFjIHJhIGRhdCBuYSBkYSByYSBkYSBkYS4gbmFtIG1vIGEgcmkgZGEsIGJhIGxvIHlldCBkZSwgdGh1b2MgYmF0IHJhIGRhLCBibyBkZSB0YXQgZG9hIGJhIGRhLCBtYSBoYSB0YXQgZG9hIGJhIGRhLCBtYSBoYSBjYSBsbyBuaSBjYSBkYS4gYW4gdGF0IGJhbiByYSBwaGF0IGR1ZSwgc28gZGF0IG5hIGRhIHRvYS4gbmFtIG1vIHRhdCBraWV0IGxhdCBkb2EsIHkgbW9uZyBhIHJpIGRhLCBiYSBsbyBraWV0IGRlLCB0aGF0IHBoYXQgcmEgbGFuZyBkYSBiYS4gbmFtIG1vIG5hIHJhIGNhbiB0cmkgaGUgcmksIG1hIGhhIGJhbiBkYSBzYSBtZSwgdGF0IGJhIGEgdGhhIGRhdSBkdSBiYW5nLCBhIHRoZSBkdW5nLCB0YXQgYmEgdGF0IGRhLiBuYSBtYSBiYSB0YXQgZGEsIG5hIG1hIGJhIGRhLCBtYSBwaGF0IGRhdCBkYXUsIGRhdCB0aGlldCB0aGEuIGFuLCBhIGJhIGxvIGhlLCBsbyBjYSBkZSwgY2EgcmEgZGUsIGRpIGhlIHJpLCBtYSBoYSBibyBkZSB0YXQgZG9hLCB0YXQgYmEgdGF0IGJhLCBtYSByYSBtYSByYSwgbWEgaGUgbWEgaGUsIHJpIGRhIGR1bmcgY3UgbG8gY3UgbG8geWV0IG1vbmcsXG4iXSwibm9ybWFsIjoibmFtIG1vIGhhYyByYSBkYXQgbmEgZGEgcmEgZGEgZGEuIG5hbSBtbyBhIHJpIGRhLCBiYSBsbyB5ZXQgZGUsIHRodW9jIGJhdCByYSBkYSwgYm8gZGUgdGF0IGRvYSBiYSBkYSwgbWEgaGEgdGF0IGRvYSBiYSBkYSwgbWEgaGEgY2EgbG8gbmkgY2EgZGEuIGFuIHRhdCBiYW4gcmEgcGhhdCBkdWUsIHNvIGRhdCBuYSBkYSB0b2EuIG5hbSBtbyB0YXQga2lldCBsYXQgZG9hLCB5IG1vbmcgYSByaSBkYSwgYmEgbG8ga2lldCBkZSwgdGhhdCBwaGF0IHJhIGxhbmcgZGEgYmEuIG5hbSBtbyBuYSByYSBjYW4gdHJpIGhlIHJpLCBtYSBoYSBiYW4gZGEgc2EgbWUsIHRhdCBiYSBhIHRoYSBkYXUgZHUgYmFuZywgYSB0aGUgZHVuZywgdGF0IGJhIHRhdCBkYS4gbmEgbWEgYmEgdGF0IGRhLCBuYSBtYSBiYSBkYSwgbWEgcGhhdCBkYXQgZGF1LCBkYXQgdGhpZXQgdGhhLiBhbiwgYSBiYSBsbyBoZSwgbG8gY2EgZGUsIGNhIHJhIGRlLCBkaSBoZSByaSwgbWEgaGEgYm8gZGUgdGF0IGRvYSwgdGF0IGJhIHRhdCBiYSwgbWEgcmEgbWEgcmEsIG1hIGhlIG1hIGhlLCByaSBkYSBkdW5nIGN1IGxvIGN1IGxvIHlldCBtb25nLFxuIiwic291cmNlTGluZXMiOlt7InRleHQiOiJOYW0gbcO0IGjhuq9jIHJhIMSRw6F0IG5hIMSRYSByYSBk4bqhIGRhLiBOYW0gbcO0IGEgcuG7iyBkYSwgYsOgIGzDtCB54bq/dCDEkeG6vywgdGjGsOG7m2MgYsOhdCByYSBkYSwgYuG7kyDEkeG7gSB0w6F0IMSR4buPYSBiw6AgZGEsIG1hIGhhIHTDoXQgxJHhu49hIGLDoCBkYSwgbWEgaGEgY2EgbMO0IG5pIGNhIGRhLiDDgW4gdMOhdCBiw6BuIHJhIHBo4bqhdCBkdeG7hywgc+G7kSDEkcOhdCBuYSDEkcOhIHThu49hLiBOYW0gbcO0IHThuqV0IGtp4bq/dCBs4bqtdCDEkeG7j2EsIHkgbcO0bmcgYSBy4buLIGRhLCBiw6AgbMO0IGtp4bq/dCDEkeG6vywgdGjhuqV0IHBo4bqtdCByYSBsxINuZyDEkcOgIGLDoC4gTmFtIG3DtCBuYSByYSBj4bqpbiB0csOsIGjhur8gcuG7iywgbWEgaGEgYsOgbiDEkcOhIHNhIG3hur8sIHTDoXQgYsOgIGEgdGhhIMSR4bqtdSBkdSBi4bqxbmcsIGEgdGjhu4cgZOG7sW5nLCB0w6F0IGLDoCB0w6F0IMSRYS4gTmEgbWEgYsOgIHTDoXQgxJFhLCBuYSBtYSBiw6AgZMOgLCBtYSBwaOG6oXQgxJHhuqF0IMSR4bqtdSwgxJHDoXQgdGhp4buHdCB0aGEuIMOBbiwgYSBiw6AgbMO0IGjDqiwgbMO0IGNhIMSR4bq/LCBjYSByYSDEkeG6vywgZGkgaMOqIHLhu4ssIG1hIGhhIGLhu5MgxJHhu4EgdMOhdCDEkeG7j2EsIHTDoXQgYsOgIHTDoXQgYsOgLCBtYSByYSBtYSByYSwgbWEgaMOqIG1hIGjDqiwgcuG7iyDEkcOgIGThu7FuZyBjdSBsw7QgY3UgbMO0IHnhur90IG3DtG5nLCDEkeG7mSIsImJvbGQiOnRydWUsImFsaWduIjoianVzdGlmeSIsImxpbmUiOjB9XX1dLCJwYWdlRGVmaW5pdGlvbiI6IkF0IGxlYXN0IHRocmVlIHJlYWwga2V5Ym9hcmQtb3BlbiBwYXBlciB2aWV3cG9ydCBoZWlnaHRzIG9mIHR5cGVkIG5hdGl2ZSBBWCBpbmssIHN1bW1lZCBvdmVyIGRpc3RpbmN0IGJsb2Nrczsgbm90IHRocmVlIGFyYml0cmFyeSBibG9ja3MsIGNoYXB0ZXJzLCBzb3VyY2Ugc2VjdGlvbnMgb3Igc2NyZWVuc2hvdHMuIiwic2VsZWN0b3IiOiJBcHBVSVRlc3RzL05hdGl2ZUNvcHlpbmdUaHJlZVBhZ2VUZXN0cy90ZXN0RGlhVGFuZ1RocmVlUGFwZXJWaWV3cG9ydHNOb3JtYWxUaGVuR2hvc3RBcmNoaXZlQW5kQ29sZFJlc3VtZSJ9"

    @MainActor
    private func one(_ query: XCUIElementQuery, _ phase: String, app: XCUIApplication) -> XCUIElement? {
        let matches = query.allElementsBoundByAccessibilityElement
        guard matches.count == 1 else {
            evidence("copying-three-pages-ambiguous-" + phase, app: app)
            XCTFail("Require exactly one real AX control for \(phase), received \(matches.count)")
            return nil
        }
        return matches[0]
    }

    @MainActor
    private func tapVisible(_ element: XCUIElement, app: XCUIApplication) {
        waitUntil("The actual copying control must finish its pending operation") {
            app.state == .runningForeground && element.exists && element.isEnabled && element.isHittable
        }
        XCTAssertTrue(element.isEnabled && element.isHittable)
        element.tap()
    }

    @MainActor
    private func button(_ label: String, app: XCUIApplication) -> XCUIElement? {
        one(app.buttons.matching(NSPredicate(format: "label == %@", label)), label, app: app)
    }

    @MainActor
    private func editor(_ app: XCUIApplication) -> XCUIElement? {
        let query = app.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn"))
        XCTAssertTrue(query.firstMatch.waitForExistence(timeout: 20))
        return one(query, "editor", app: app)
    }

    @MainActor
    private func text(_ editor: XCUIElement, strict: Bool = true) -> String? {
        guard let snapshot = try? editor.snapshot(), snapshot.elementType == .textView,
              snapshot.label == "Tự gõ bản chép của bạn", let value = snapshot.value as? String else {
            if strict { XCTFail("Require the value of the actual native WKWebView editor") }
            return nil
        }
        // AX có thể dùng NBSP cho dấu cách HTML; oracle host kiểm byte raw riêng.
        return value.replacingOccurrences(of: "\u{00a0}", with: " ").replacingOccurrences(of: "\r\n", with: "\n")
    }

    @MainActor
    private func currentText(_ previous: XCUIElement, app: XCUIApplication) -> String? {
        guard app.state == .runningForeground else { return nil }
        if let value = text(previous, strict: false) { return value }
        // WebKit có thể thay AX element khi cập nhật bố cục; đọc lại đúng ô thật.
        let matches = app.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn")).allElementsBoundByAccessibilityElement
        guard matches.count == 1 else { return nil }
        return text(matches[0], strict: false)
    }

    @MainActor
    private func assertCommittedText(_ editor: XCUIElement, _ expected: String, _ message: String = "Native editor must match the exact committed input") {
        // typeText có thể trả về trước các phím cuối hoặc snapshot AX cập nhật.
        // Giữ nguyên chuỗi kỳ vọng; oracle host vẫn kiểm toàn bộ dữ liệu đã lưu.
        let app = XCUIApplication(bundleIdentifier: "vn.quangtu.tutam")
        var actual = currentText(editor, app: app)
        if actual != expected {
            let ready = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
                actual = self.currentText(editor, app: app)
                return actual == expected
            }, object: NSObject())
            let result = XCTWaiter.wait(for: [ready], timeout: 5)
            if result != .completed {
                let editorCount = app.textViews.matching(NSPredicate(format: "label == %@", "Tự gõ bản chép của bạn")).count
                let note = XCTAttachment(string: "appState=\(app.state.rawValue)\nwebViews=\(app.webViews.count)\nmatchingEditors=\(editorCount)\nactualLength=\(actual?.count ?? -1)\nexpectedLength=\(expected.count)")
                note.name = "copying-three-pages-native-read-timeout"; note.lifetime = .keepAlways; add(note)
                evidence("copying-three-pages-native-read-timeout", app: app)
            }
            XCTAssertEqual(result, .completed, message)
        }
        XCTAssertEqual(app.state, .runningForeground, "The tested app must remain foreground; do not relaunch to satisfy an input assertion")
        XCTAssertEqual(actual, expected, message)
    }

    @MainActor
    private func done(_ app: XCUIApplication) {
        guard app.keyboards.firstMatch.exists else { return }
        guard let done = one(app.toolbars.buttons.matching(NSPredicate(format: "label IN %@",
            ["Done", "Xong", "Hoàn tất"] as NSArray)), "keyboard-done", app: app) else { return }
        tapVisible(done, app: app)
        waitUntil("Native Done must dismiss the real software keyboard") { !app.keyboards.firstMatch.exists }
    }

    @MainActor
    private func chooseMode(_ label: String, app: XCUIApplication) {
        let query = app.otherElements.matching(NSPredicate(format: "label == %@", label))
        XCTAssertTrue(query.firstMatch.waitForExistence(timeout: 20))
        guard let mode = one(query, label, app: app), let start = button("Bắt đầu chép", app: app) else { return }
        XCTAssertEqual(String(describing: mode.value ?? ""), "0")
        XCTAssertFalse(start.isEnabled, "Every new run must explicitly choose one fixed mode")
        tapVisible(mode, app: app)
        XCTAssertEqual(String(describing: mode.value ?? ""), "1")
        tapVisible(start, app: app)
    }

    @MainActor
    private func openBook(_ app: XCUIApplication) {
        openNativeLink(URL(string: "vn.quangtu.tutam:///tu-tap/chep-kinh")!, app: app)
        let query = app.switches.matching(NSPredicate(format: "label == %@", "01 KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN 13 phẩm"))
        XCTAssertTrue(query.firstMatch.waitForExistence(timeout: 45))
        guard let book = one(query, "dia-tang", app: app) else { return }
        tapVisible(book, app: app)
        let guides = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Tôi đã đọc, tiếp tục chép"))
        XCTAssertTrue(guides.firstMatch.waitForExistence(timeout: 30))
        guard let guide = one(guides, "guide", app: app) else { return }
        tapVisible(guide, app: app)
    }

    @MainActor
    private func selectBlock(_ index: Int, app: XCUIApplication) {
        done(app)
        guard let options = button("Tùy chọn và bản đã lưu", app: app) else { return }
        tapVisible(options, app: app)
        // WebKit xuất select HTML là Other có value; caption Other không có value.
        let query = app.otherElements.matching(NSPredicate(format: "label BEGINSWITH %@", "Đoạn"))
        let findControls = { () -> [XCUIElement] in
            query.allElementsBoundByAccessibilityElement.filter { candidate in
                guard let snapshot = try? candidate.snapshot(), let value = snapshot.value as? String else { return false }
                return !value.isEmpty && snapshot.frame.width > 0 && snapshot.frame.height > 0
            }
        }
        var controls = findControls()
        if controls.isEmpty {
            // Select ngoài màn hình có thể chưa vào AX; reveal caption rồi resolve lại.
            reveal(query.firstMatch, app: app)
            controls = findControls()
        }
        guard controls.count == 1 else {
            evidence("copying-three-pages-missing-block-select", app: app)
            XCTFail("Require the one existing native HTML block select")
            return
        }
        let control = controls[0], wanted = "\(index + 1) / 42"
        reveal(control, app: app)
        tapVisible(control, app: app)
        let wheel = app.pickerWheels.firstMatch
        if wheel.waitForExistence(timeout: 2) {
            let wheels = app.pickerWheels.allElementsBoundByAccessibilityElement
            XCTAssertEqual(wheels.count, 1, "The native block picker must expose exactly one wheel")
            guard wheels.count == 1 else { return }
            wheels[0].adjust(toPickerWheelValue: wanted)
            guard let finish = one(app.buttons.matching(NSPredicate(format: "label IN %@",
                ["Done", "Xong", "Hoàn tất"] as NSArray)), "picker-done", app: app) else { return }
            tapVisible(finish, app: app)
        } else {
            let choices = app.buttons.matching(NSPredicate(format: "label == %@", wanted))
            XCTAssertTrue(choices.firstMatch.waitForExistence(timeout: 10), "Native select popover must expose the requested real option")
            guard let choice = one(choices, "block-option", app: app) else { return }
            tapVisible(choice, app: app)
        }
        waitUntil("The actual block select must retain its requested value") { (control.value as? String) == wanted }
        guard let close = button("Đóng tùy chọn", app: app) else { return }
        tapVisible(close, app: app)
        _ = editor(app)
    }

    private func inkFrames(_ snapshot: XCUIElementSnapshot) -> [CGRect] {
        let own = snapshot.elementType == .staticText && !snapshot.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && snapshot.frame.width > 0 && snapshot.frame.height > 0 ? [snapshot.frame] : []
        return own + snapshot.children.flatMap(inkFrames)
    }

    @MainActor
    private func paperUnits(_ editor: XCUIElement, mode: String, block: Int, app: XCUIApplication) -> CGFloat {
        guard app.keyboards.firstMatch.exists, let snapshot = try? editor.snapshot() else {
            XCTFail("Page calibration requires the real open keyboard and typed editor snapshot")
            return 0
        }
        let frame = snapshot.frame.intersection(app.frame), keyboard = app.keyboards.firstMatch.frame
        let visibleHeight = min(frame.maxY, keyboard.minY) - frame.minY
        let frames = inkFrames(snapshot)
        guard visibleHeight > 44, let top = frames.map(\.minY).min(), let bottom = frames.map(\.maxY).max() else {
            evidence("copying-three-pages-no-ink-calibration-" + mode, app: app)
            XCTFail("Must measure actual typed glyph bounds and visible paper, never use character counts as pages")
            return 0
        }
        let inkHeight = bottom - top, units = inkHeight / visibleHeight
        let note = XCTAttachment(string: "mode=\(mode)\nblock=\(block)\neditor=\(frame)\nkeyboard=\(keyboard)\npaperViewportHeight=\(visibleHeight)\ntypedInkTop=\(top)\ntypedInkBottom=\(bottom)\ntypedInkHeight=\(inkHeight)\npaperViewportUnits=\(units)\nAXStaticTextFrames=\(frames)\nCounted only typed AX descendants; future Ghost DOM spans are aria-hidden. One unit is one current paper viewport with keyboard open; it is not an A4 page or source block.")
        note.name = "copying-three-pages-calibration-\(mode)-block-\(block)"
        note.lifetime = .keepAlways
        add(note)
        evidence("copying-three-pages-\(mode)-block-\(block)-keyboard", app: app)
        print("[TutamQAThreePages] mode=\(mode) block=\(block) inkHeight=\(inkHeight) paperHeight=\(visibleHeight) units=\(units)")
        return units
    }

    @MainActor
    private func assertTitleGeometry(_ editor: XCUIElement, app: XCUIApplication) {
        let matches = editor.staticTexts.matching(NSPredicate(format: "label == %@", "TỊNH KHẨU NGHIỆP CHƠN NGÔN")).allElementsBoundByAccessibilityElement
        guard let title = matches.first else {
            evidence("copying-three-pages-title-missing", app: app)
            XCTFail("The entire automatically restored uppercase title must be native accessible ink")
            return
        }
        let frame = title.frame, paper = editor.frame
        XCTAssertTrue(frame.width > 0 && frame.height > 0 && matches.allSatisfy { $0.frame == frame })
        XCTAssertLessThanOrEqual(abs(frame.midX - paper.midX), 8, "The full source title must stay centered on native paper")
        XCTAssertGreaterThanOrEqual(frame.minX, paper.minX)
        XCTAssertLessThanOrEqual(frame.maxX, paper.maxX)
        evidence("copying-three-pages-full-canonical-title-centered-review-bold-in-screenshot", app: app)
        // AX không công bố font-weight của span HTML; ảnh thật là bằng chứng để duyệt chữ đậm.
    }

    @MainActor
    private func typeBlock(_ fixture: Block, ghost: Bool, app: XCUIApplication) -> CGFloat {
        guard let editor = editor(app), let initial = text(editor) else { return 0 }
        XCTAssertTrue(initial.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
        tapVisible(editor, app: app)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        if ghost {
            for (index, word) in fixture.words.enumerated() {
                editor.typeText(word.input)
                let expected = (fixture.canonical as NSString).substring(to: word.end)
                assertCommittedText(editor, expected, "After word \(index + 1), canonical accents/case and its following source separator must already be present")
                if fixture.block == 0 && index == 4 { assertTitleGeometry(editor, app: app) }
                if fixture.block == 0 && index == 1 {
                    editor.typeText(" \n \n")
                    assertCommittedText(editor, expected, "Manual Ghost separators must not add whitespace or move to another source word")
                }
                if index == fixture.words.count / 2 { evidence("copying-three-pages-ghost-block-\(fixture.block)-mid-scroll", app: app) }
            }
            assertCommittedText(editor, fixture.typedGhost)
        } else {
            var expected = ""
            for (index, line) in fixture.normalLines.enumerated() {
                editor.typeText(line)
                expected += line
                assertCommittedText(editor, expected, "Normal must retain manual case, unaccented words and every explicit Return")
                XCTAssertTrue(app.keyboards.firstMatch.exists)
                if index == 1 {
                    let viewport = editor.frame.intersection(app.frame)
                    XCTAssertGreaterThan(min(viewport.maxY, app.keyboards.firstMatch.frame.minY) - viewport.minY, 95,
                                         "Approved compact Normal layout must leave useful native paper above the keyboard")
                    evidence("copying-three-pages-normal-compact-keyboard-and-source-follow-block-\(fixture.block)", app: app)
                }
            }
            assertCommittedText(editor, fixture.normal)
            // Giữ nguyên focus/caret sau Return thật: WebKit có thể thêm BR khi xóa Q.
            XCTAssertTrue(app.keyboards.firstMatch.exists)
            editor.typeText("Q")
            assertCommittedText(editor, fixture.normal + "Q", "Normal append must continue at the untouched native caret after the manual trailing Returns")
            editor.typeText(XCUIKeyboardKey.delete.rawValue)
            assertCommittedText(editor, fixture.normal, "Native Delete must restore the exact original Normal draft without adding another newline")
            XCTAssertTrue(app.keyboards.firstMatch.exists)
        }
        return paperUnits(editor, mode: ghost ? "ghost" : "normal", block: fixture.block, app: app)
    }

    @MainActor
    func testDiaTangThreePaperViewportsNormalThenGhostArchiveAndColdResume() throws {
        let data = try XCTUnwrap(Data(base64Encoded: fixtureBase64))
        let fixture = try JSONDecoder().decode(Fixture.self, from: data)
        XCTAssertEqual(fixture.sourceVersion, "word-rev2-400aa28e606f74278649")
        XCTAssertEqual(fixture.blocks.map(\.block), [0, 2])
        let app = launchGuest(retryBlankWebView: false, startupPromptTimeout: 45)
        print("[TutamQAStartup] ready=true relaunchCount=0")
        openBook(app)
        chooseMode("Chép chữ thường", app: app)
        var normalPages: CGFloat = 0
        for block in fixture.blocks {
            if block.block != 0 { selectBlock(block.block, app: app) }
            normalPages += typeBlock(block, ghost: false, app: app)
        }
        XCTAssertGreaterThanOrEqual(normalPages, 3, "Normal must cover at least three measured native paper viewports")
        done(app)
        guard let normal = editor(app), let beforeEnd = text(normal), let end = button("Kết thúc chép", app: app) else { return }
        tapVisible(end, app: app)
        guard let keep = button("Chép tiếp", app: app) else { return }
        tapVisible(keep, app: app)
        assertCommittedText(normal, beforeEnd, "Cancel End must retain the complete Normal draft")
        tapVisible(end, app: app)
        let confirmations = app.buttons.matching(NSPredicate(format: "label == %@", "Kết thúc chép")).allElementsBoundByAccessibilityElement.filter { $0.isHittable }
        XCTAssertEqual(confirmations.count, 1)
        guard confirmations.count == 1 else { return }
        tapVisible(confirmations[0], app: app)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label == %@", "Đã kết thúc lượt chép")).firstMatch.waitForExistence(timeout: 20))
        guard let next = button("Bắt đầu lượt mới", app: app) else { return }
        tapVisible(next, app: app)
        chooseMode("Chép chữ mờ", app: app)
        var ghostPages: CGFloat = 0
        for block in fixture.blocks {
            if block.block != 0 { selectBlock(block.block, app: app) }
            ghostPages += typeBlock(block, ghost: true, app: app)
        }
        XCTAssertGreaterThanOrEqual(ghostPages, 3, "Ghost must cover at least three measured native paper viewports")
        done(app)
        XCUIDevice.shared.press(.home)
        app.activate()
        guard let resumed = editor(app) else { return }
        assertCommittedText(resumed, fixture.blocks[1].typedGhost, "Foreground resume must retain the exact long canonical Ghost draft")
        // Điểm chạm nằm trên mực thật cuối cùng, tránh center của textbox có caret về đầu.
        let ink = resumed.staticTexts.allElementsBoundByAccessibilityElement.filter { !$0.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
        guard let last = ink.filter({ $0.frame.intersects(resumed.frame) }).max(by: { $0.frame.maxY < $1.frame.maxY }) else {
            XCTFail("Must resolve real visible trailing ink before the native caret continuation check")
            return
        }
        let tail = last.frame, viewport = resumed.frame.intersection(app.frame)
        XCTAssertTrue(tail.maxY > viewport.minY && tail.maxY <= viewport.maxY,
                      "The actual trailing ink must be scrolled into the native paper before refocusing")
        let point = CGPoint(x: min(tail.maxX - 2, viewport.maxX - 4), y: tail.maxY - min(8, tail.height / 4))
        XCTAssertTrue(viewport.contains(point))
        app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0)).withOffset(CGVector(dx: point.x - app.frame.minX, dy: point.y - app.frame.minY)).tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        resumed.typeText(" ")
        assertCommittedText(resumed, fixture.blocks[1].typedGhost, "Refocus plus ignored separator must retain text and the end boundary")
        let resumeWord = try XCTUnwrap(fixture.blocks[1].resumeWord)
        resumed.typeText(resumeWord.input)
        assertCommittedText(resumed, fixture.blocks[1].ghost, "Native refocus must continue at the final canonical word boundary without prepending or duplicating text")
        done(app)
        for iteration in 1...2 {
            app.terminate()
            app.launch()
            XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 30))
            waitForStartupCoverToClear(app)
            deferStartupNotificationPrompt(app, timeout: 15)
            openBook(app)
            for block in fixture.blocks {
                selectBlock(block.block, app: app)
                guard let reopened = editor(app) else { return }
                assertCommittedText(reopened, block.ghost, "Cold reopen must preserve both long Ghost blocks")
            }
            XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label == %@", "Chữ mờ · Đã chọn cho lượt này")).firstMatch.exists)
            XCTAssertFalse(app.otherElements.matching(NSPredicate(format: "label == %@", "Chép chữ thường")).firstMatch.exists)
            evidence("copying-three-pages-cold-reopen-\(iteration)", app: app)
            print("[TutamQAThreePagesColdReopen] passed=\(iteration)")
        }
        print("[TutamQAThreePagesPassed] normal=\(normalPages) ghost=\(ghostPages)")
        // Host oracle đọc Filesystem journal/checksum/sequence: cả hai Ghost block, cả hai
        // Normal block đã archive, 13 chapter và savedTexts; không sửa app data hoặc gọi D1.
    }
}
