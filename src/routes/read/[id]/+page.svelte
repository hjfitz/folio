<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import ReaderText from '#lib/ReaderText.svelte';
  let { data } = $props();
  let isRead = $derived(data.article.isRead);
  let busy = $state(false);
  async function toggle() {
    busy = true;
    try {
      const next = !isRead;
      const response = await fetch('/api/read', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: data.article.id, read: next }) });
      if (!response.ok) throw new Error('Could not save reading state');
      await invalidateAll();
    } catch { alert('Could not save reading state. Please try again.'); }
    finally { busy = false; }
  }
</script>
<svelte:head><title>{data.article.title} · Folio</title><meta name="robots" content="noindex"/></svelte:head>
<div class="reader" style={'--feed-accent:' + data.article.accent}>
  <a class="back sans" href="/">← Back to reader</a>
  <div class="reading-head">
    <div class="publication sans"><span class="feed-mark" aria-hidden="true"></span>{data.article.publication}<span aria-hidden="true">·</span><time datetime={data.article.publishedAt ?? data.article.firstSeenAt}>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'Europe/London' }).format(new Date(data.article.publishedAt ?? data.article.firstSeenAt))}</time></div>
    <h1>{data.article.title}</h1>
    {#if data.reading.content?.byline}<p class="byline sans">By {data.reading.content.byline}</p>{/if}
    <div class="reading-actions sans"><a href={data.article.url} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open original ↗</a><button disabled={busy} onclick={toggle}>{isRead ? 'Mark unread' : 'Mark read'}</button></div>
  </div>
  {#if data.reading.content}
    {#if data.reading.stale}<p class="notice sans" role="status">The publisher page is unavailable. Showing the last saved reading copy.</p>{/if}
    <div class="reading-body">
      {#each data.reading.content.blocks as block}
        {#if block.kind === 'paragraph'}<p><ReaderText segments={block.segments}/></p>
        {:else if block.kind === 'heading'}<h2><ReaderText segments={block.segments}/></h2>
        {:else if block.kind === 'quote'}<blockquote><ReaderText segments={block.segments}/></blockquote>
        {:else if block.kind === 'code'}<pre><code><ReaderText segments={block.segments}/></code></pre>
        {:else if block.kind === 'list'}
          {#if block.ordered}<ol>{#each block.items as item}<li><ReaderText segments={item}/></li>{/each}</ol>
          {:else}<ul>{#each block.items as item}<li><ReaderText segments={item}/></li>{/each}</ul>{/if}
        {:else if block.kind === 'image'}<figure><img src={block.src} alt={block.alt} loading="lazy" referrerpolicy="no-referrer"/>{#if block.caption}<figcaption>{block.caption}</figcaption>{/if}</figure>{/if}
      {/each}
    </div>
  {:else}
    <div class="fallback"><h2>Reading copy unavailable</h2><p>We couldn’t extract this publisher page. You can still read the article at its original location.</p>{#if data.article.excerpt}<p class="excerpt">{data.article.excerpt}</p>{/if}<a class="button" href={data.article.url} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open original ↗</a><a class="retry sans" href={'/read/' + data.article.id + '?refresh=1'}>Try extraction again</a></div>
  {/if}
  <div class="endnote sans"><span class="endmark" aria-hidden="true"></span><p>Originally published by {data.article.publication}.</p><a href={data.article.url} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">View at publisher ↗</a></div>
</div>
<style>
.reader{--feed-accent:#285540}.back{display:inline-flex;align-items:center;min-height:44px;font-size:13px;color:#565e58;text-decoration:none}.back:hover{text-decoration:underline}.reading-head{padding:45px 0 32px;border-bottom:1px solid #e3e7e3}.publication{display:flex;align-items:center;flex-wrap:wrap;gap:10px;color:var(--feed-accent);font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase}.publication time{color:#565e58;font-weight:400}.feed-mark{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--feed-accent)}h1{font-size:clamp(38px,5vw,56px);line-height:1.1;margin:18px 0 15px}.byline{font-size:14px;color:#565e58;margin:0 0 20px}.reading-actions{display:flex;gap:24px;align-items:center;flex-wrap:wrap;margin-top:26px;font-size:13px;font-weight:600}.reading-actions a,.reading-actions button{display:inline-flex;align-items:center;min-height:44px;color:var(--feed-accent)}.reading-actions button{border:0;background:none;text-decoration:underline;padding:0;font:inherit;cursor:pointer}.reading-body{padding:30px 0 70px;font-size:18px;line-height:1.68}.reading-body :global(p){margin:0 0 1.35em}.reading-body :global(h2){font-size:27px;line-height:1.3;margin:1.8em 0 .65em;color:#202522}.reading-body :global(blockquote){border-left:3px solid var(--feed-accent);margin:1.8em 0;padding:.2em 0 .2em 24px;color:#46534b;font-style:italic}.reading-body :global(ol),.reading-body :global(ul){padding-left:28px;margin:0 0 1.5em}.reading-body :global(li){padding-left:5px;margin:0 0 .5em}.reading-body :global(a){color:var(--feed-accent)}.reading-body :global(figure){margin:2.5em -25px;text-align:center}.reading-body :global(img){max-width:100%;height:auto;max-height:720px;object-fit:contain;border-radius:3px}.reading-body :global(figcaption){margin-top:9px;font:13px/1.5 'IBM Plex Sans',Arial,sans-serif;color:#565e58}.reading-body :global(pre){white-space:pre-wrap;overflow-wrap:anywhere;padding:20px;background:#f5f7f5;font-size:14px}.notice{padding:12px 15px;background:#f7f5ed;border-left:3px solid #9e8052;font-size:13px}.fallback{padding:48px 0 70px}.fallback h2{font-size:26px;margin:0 0 10px}.fallback p{color:#565e58}.fallback .excerpt{border-left:2px solid var(--feed-accent);padding-left:18px}.retry{display:inline-flex;align-items:center;min-height:44px;margin-left:18px;font-size:13px}.endnote{border-top:1px solid #e3e7e3;padding:30px 0 0;color:#565e58;font-size:13px}.endnote p{margin:5px 0}.endmark{display:inline-block;width:30px;height:3px;background:var(--feed-accent)}@media(max-width:600px){.reading-head{padding-top:25px}.reading-body :global(figure){margin-left:0;margin-right:0}.reading-body{font-size:17px}.retry{margin-left:0;display:flex}}
</style>
