import { Tr } from '../i18n';
import { useState } from 'react';
import { useSession } from '../App';
import { can, hideItem, listReports, publishModule, resolveReport } from '../services/data';
import { Loadable, useLoad, when } from '../components/ui';
import { ask, Notice } from '../components/feedback';

const TABS = [
  ['removal', 'Removal requests'],
  ['correction', 'Corrections'],
  ['suggest', 'Suggestions'],
  ['feedback', 'Feedback'],
];

export default function ReportsPage() {
  const { admin } = useSession();
  const [tab, setTab] = useState('removal');
  const state = useLoad(listReports);
  const [message, setMessage] = useState(null);
  const resolve = async (id, status) => {
    await resolveReport(id, status);
    state.reload();
  };
  const hideNow = async (report, data) => {
    if (!data.targetId || !data.targetModule) return;
    if (!await ask(`Hide ${data.targetId} from the app now?`)) return;
    await hideItem(data.targetId, data.targetModule, `Removal request ${report.id}`);
    await publishModule(data.targetModule, `Hidden after removal request ${report.id}`);
    await resolveReport(report.id, 'hidden');
    setMessage(`${data.targetId} is hidden; phones get it on their next refresh.`);
    state.reload();
  };
  return (
    <>
      <h1>
        <Tr>Reports</Tr>
      </h1>
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? 'tab on' : 'tab'} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      <Notice text={message} />
      <Loadable state={state} empty="No open reports.">
        {reports => {
          const list = reports.map(r => ({ r, d: JSON.parse(r.json) })).filter(({ r }) => r.mode === tab || (tab === 'feedback' && !TABS.some(([k]) => k === r.mode)));
          if (!list.length) return <p className="empty">Nothing in this tab.</p>;
          return list.map(({ r, d }) => (
            <div key={r.id} className={`card report ${r.mode === 'removal' ? 'alert' : ''}`}>
              <div className="row between">
                <b>{d.targetId ?? (d.name || 'General')}</b>
                <span className="muted small">{when(r.createdAt)}</span>
              </div>
              <p>{d.details || '—'}</p>
              <p className="muted small">
                {d.who ? `Requested by: ${d.who} · ` : ''}
                {d.email ? `Contact: ${d.email} · ` : ''}
                {d.sourceLink ? (
                  <a href={d.sourceLink} target="_blank" rel="noreferrer">
                    source
                  </a>
                ) : null}
              </p>
              {can.moderate(admin.role) ? (
                <div className="row">
                  {r.mode === 'removal' && d.targetId && can.publish(admin.role) ? (
                    <button className="btn danger small" onClick={() => hideNow(r, d)}>
                      Hide now
                    </button>
                  ) : null}
                  <button className="btn small" onClick={() => resolve(r.id, 'resolved')}>
                    Mark resolved
                  </button>
                  <button className="btn ghost small" onClick={() => resolve(r.id, 'rejected')}>
                    Reject
                  </button>
                </div>
              ) : null}
            </div>
          ));
        }}
      </Loadable>
    </>
  );
}
