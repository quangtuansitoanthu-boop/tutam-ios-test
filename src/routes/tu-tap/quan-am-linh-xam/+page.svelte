<script lang="ts">
  import QuanAmDivinationScreen from '$lib/components/practice/divination/QuanAmDivinationScreen.svelte';
  import { getDivinationCopy } from '$lib/i18n/divination-ui';
  import { getLocaleContext } from '$lib/stores/locale.svelte';
  import { getSessionContext } from '$lib/stores/session.svelte';

  const session = getSessionContext();
  const locale = getLocaleContext();
  const copy = $derived(getDivinationCopy(locale.current === 'en'));
  const principal = $derived(session.value.authenticated ? session.value.user?.id ?? null : null);
</script>

<svelte:head>
  <title>{copy.quanAm.pageTitle}</title>
</svelte:head>

{#key principal}
  <QuanAmDivinationScreen />
{/key}
