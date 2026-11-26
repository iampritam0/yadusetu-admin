import { Tr } from "../i18n";
import { Link } from "react-router-dom";
import { useSession } from "../App";
import {
  can,
  getCatalog,
  listContent,
  listQueue,
  resolveQueue,
} from "../services/data";
import { similarity } from "../services/duplicates";
import { Loadable, useLoad, when } from "../components/ui";

// Queue items plus a possible-duplicate hint: same link already used by an item, or a title very
// close to something in the app (bundled catalog or items made in the panel).
async function loadQueue() {
  const items = await listQueue();
  const modules = [...new Set(items.map((i) => i.module).filter(Boolean))];
  const [catalogs, content] = await Promise.all([
    Promise.all(
      modules.map((m) =>
        getCatalog(m)
          .then((c) => c.rows)
          .catch(() => []),
      ),
    ),
    listContent().catch(() => []),
  ]);
  const known = [
    ...catalogs.flat().map((r) => ({ id: r.id, title: r.title?.en ?? "" })),
    ...content.map((c) => ({ id: c.id, title: c.title, json: c.json })),
  ];
  return items.map((item) => {
    const byUrl = content.find((c) => item.url && c.json?.includes(item.url));
    const byTitle = byUrl
      ? null
      : known.find((k) => similarity(k.title, item.title) >= 0.8);
    return {
      ...item,
      duplicate: byUrl
        ? { id: byUrl.id, why: "same link" }
        : byTitle
          ? { id: byTitle.id, why: "similar title" }
          : null,
    };
  });
}

const KIND = {
  newPerson: "New person",
  newArticle: "New Wikipedia article",
  bioChanged: "Wikipedia page changed",
  feedItem: "News",
};

// What the finder knows: Hindi name, short description, dates and photo (Wikidata), or how much a
// known person's Wikipedia page changed with a link to the exact edit.
function Details({ item }) {
  const d = item.details;
  if (!d) return null;
  const years = [d.born?.slice(0, 4), d.died?.slice(0, 4)]
    .filter(Boolean)
    .join("–");
  return (
    <div className="small queue-details">
      {d.image ? (
        <img src={d.image} alt="" loading="lazy" width="44" height="44" />
      ) : null}
      <div>
        {[
          d.nameHi,
          d.description,
          years ? (d.died ? years : `born ${years}`) : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        {d.hiwiki && d.enwiki ? (
          <div>
            <a
              href={`https://hi.wikipedia.org/wiki/${encodeURIComponent(d.hiwiki.replace(/ /g, "_"))}`}
              target="_blank"
              rel="noreferrer"
            >
              Hindi Wikipedia
            </a>
          </div>
        ) : null}
        {item.kind === "bioChanged" ? (
          <div>
            {d.sizeChange > 0
              ? `${d.sizeChange} bytes added`
              : `${-d.sizeChange} bytes removed`}{" "}
            · open the link to see exactly what changed, then update the person
            in App items
          </div>
        ) : null}
        {d.died && item.kind === "newPerson" ? (
          <div className="error">Has died: put in the right section</div>
        ) : null}
      </div>
    </div>
  );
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
      <p className="muted">
        Found every 6 hours by the free GitHub Action. News goes to the app by
        itself (you can edit or hide it under Content). People found on Wikidata
        and Wikipedia, and big changes to a known person's Wikipedia page, wait
        here for you: check them, then create a draft or ignore.
      </p>
      <Loadable
        state={state}
        empty="Nothing new. The next scheduled run will add items here."
      >
        {(items) => (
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
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <a href={item.url} target="_blank" rel="noreferrer">
                      {item.title}
                    </a>
                    <div className="muted small">
                      {KIND[item.kind] ?? "News"} · {when(item.foundAt)}
                    </div>
                    <Details item={item} />
                    {item.duplicate ? (
                      <div className="small error">
                        Possible duplicate ({item.duplicate.why}):{" "}
                        <code>{item.duplicate.id}</code>
                      </div>
                    ) : null}
                  </td>
                  <td className="small">{item.source}</td>
                  <td>{item.module}</td>
                  <td className="actions">
                    {can.edit(admin.role) ? (
                      <>
                        {item.kind === "bioChanged" ? (
                          <button
                            className="btn small"
                            onClick={() => act(item.id, "done")}
                          >
                            Done
                          </button>
                        ) : (
                          <Link
                            className="btn small"
                            to={`/content/new?${new URLSearchParams({ module: item.module, title: item.title, url: item.url, source: item.source })}`}
                            onClick={() => resolveQueue(item.id, "drafted")}
                          >
                            Create draft
                          </Link>
                        )}
                        <button
                          className="btn ghost small"
                          onClick={() => act(item.id, "ignored")}
                        >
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
