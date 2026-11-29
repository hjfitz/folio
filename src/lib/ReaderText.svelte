<script lang="ts">
  let { segments }: { segments: { text: string; href: string | null }[] } = $props();
</script>
{#each segments as segment}{#if segment.href}<a href={segment.href} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">{segment.text}</a>{:else}{segment.text}{/if}{/each}
