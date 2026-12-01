<script lang="ts">
  import NameCopying from '$lib/components/practice/name-copying/NameCopying.svelte';
  import { getSessionContext } from '$lib/stores/session.svelte';
  import { NAME_COPYING_COPY as copy } from '$lib/domain/practice/name-copying-copy';
  import { createInterfaceTranslator } from '$lib/i18n/copying-interface';
  import { getLocaleContext } from '$lib/stores/locale.svelte';
  const t = createInterfaceTranslator();
  const locale = getLocaleContext();
  const session = getSessionContext();
  const principal = $derived(session.value.authenticated ? session.value.user?.id ?? null : null);
</script>

<svelte:head><title>{t(copy.title)} · {locale.current === 'en' ? 'Buddhist Practice' : 'Tu Tập Phật Pháp'}</title></svelte:head>

{#key principal}
  <NameCopying {principal} />
{/key}
