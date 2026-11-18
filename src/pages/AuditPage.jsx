import { Tr } from '../i18n';
import { listAudit } from '../services/data';
import { Loadable, useLoad, when } from '../components/ui';

export default function AuditPage() {
  const state = useLoad(listAudit);
  return (
    <>
      <h1>
        <Tr>Audit log</Tr>
      </h1>
      <p className="muted">Every change made in the panel. Entries cannot be edited or deleted.</p>
      <Loadable state={state} empty="No entries yet.">
        {rows => (
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Action</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td className="small">{when(r.at)}</td>
                  <td>{r.actorName ?? r.actorUid}</td>
                  <td>{r.action}</td>
                  <td className="small">
                    {r.target}
                    {r.note ? <div className="muted">{r.note}</div> : null}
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
