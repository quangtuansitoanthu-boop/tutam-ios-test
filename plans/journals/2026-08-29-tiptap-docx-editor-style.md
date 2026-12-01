# Tiptap DOCX editor style

The shared editor already used Tiptap 3 and Lucide, so the professional result did not require replacing the editing engine. The work focused on the chrome: neutral tokens, flat controls, semantic hairline groups, a gray workspace, and a white paper surface. Existing formatting, uploads, sanitizer boundaries, preview modes, and mobile modal ownership stayed intact.

The supplied reference made zoom part of the visual hierarchy. It was implemented as local view state so it never enters serialized HTML. The first version tried to compensate percentage width while also using CSS `zoom`; independent review caught that this reversed page geometry. Removing the second compensation restored correct browser sizing. Regression checks now exercise both 75% and 125% at 320px and 375px, including edit and preview bounds.

The article variant keeps its two-row mobile toolbar because mode actions otherwise squeeze formatting controls. The chapter variant remains single-row. Both variants use 44px targets and contained command scrolling, while only active/focus/safe states use the Tutam gold accent.
