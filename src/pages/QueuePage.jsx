import { Tr } from '../i18n';
import { Link } from 'react-router-dom';
import { useSession } from '../App';
import { can, getCatalog, listContent, listQueue, resolveQueue } from '../services/data';
import { similarity } from '../services/duplicates';
import { Loadable, useLoad, when } from '../components/ui';

// Queue items plus a possible-duplicate hint: same link already used by an item, or a title very
// close to something in the app (bundled catalog or items made in the panel).
async function loadQueue() {
  const items = await listQueue();
  const modules = [...new Set(items.map(i => i.module).filter(Boolean))];
  const [catalogs, content] = await Promise.all([Promise.all(modules.map(m => getCatalog(m).then(c => c.rows).catch(() => []))), listContent().catch(() => [])]);
  const known = [...catalogs.flat().map(r => ({ id: r.id, title: r.title?.en ?? '' })), ...content.map(c => ({ id: c.id, title: c.title, json: c.json }))];
  return items.map(item => {
    const byUrl = content.find(c => item.url && c.json?.includes(item.url));
    const byTitle = byUrl ? null : known.find(k => similarity(k.title, item.title) >= 0.8);
    return { ...item, duplicate: byUrl ? { id: byUrl.id, why: 'same link' } : byTitle ? { id: byTitle.id, why: 'similar title' } : null };
  });
}

export default function QueuePage() {
  const { admin } = useSession();
  const state = useLoad(loadQueue);
  const act = async (id, status) => {
    await resolveQueue(id, status);
    state.reload();
  };
  return (
    <>
      <h1>
        <Tr>Discovery queue</Tr>
      </h1>
      <p className="muted">Found every 6 hours by the free GitHub Action (new Wikipedia articles, trusted news feeds). Nothing is published automatically: create a draft and write the text yourself.</p>
      <Loadable state={state} empty="Nothing new. The next scheduled run will add items here.">
        {items => (
          <table className="table">
            <thead>
              <tr>
                <th>Found</th>
                <th>Source</th>
                <th>Suggested module</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td>
                    <a href={item.url} target="_blank" rel="noreferrer">
                      {item.title}
                    </a>
                    <div className="muted small">
                      {item.kind === 'newArticle' ? 'New Wikipedia article' : 'News'} · {when(item.foundAt)}
                    </div>
                    {item.duplicate ? (
                      <div className="small error">
                        Possible duplicate ({item.duplicate.why}): <code>{item.duplicate.id}</code>
                      </div>
                    ) : null}
                  </td>
                  <td className="small">{item.source}</td>
                  <td>{item.module}</td>
                  <td className="actions">
                    {can.edit(admin.role) ? (
                      <>
                        <Link
                          className="btn small"
                          to={`/content/new?${new URLSearchParams({ module: item.module, title: item.title, url: item.url, source: item.source })}`}
                          onClick={() => resolveQueue(item.id, 'drafted')}>
                          Create draft
                        </Link>
                        <button className="btn ghost small" onClick={() => act(item.id, 'ignored')}>
                          Ignore
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Loadable>
    </>
  );
}
