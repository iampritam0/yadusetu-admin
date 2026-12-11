// Daily quiz (owner's request, 10 Dec 2026): the question list and the champion's photo check.
// Only approved questions are used. The server picks 5 a day at 8 am, the longest unused first.
// Handlers write drafts; a master or super admin approves them and decides on the champion.
import { useMemo, useState } from 'react';
import { useSession } from '../App';
import { can, listChampions, listQuizQuestions, newQuizId, quizProblems, removeQuizQuestion, saveQuizQuestions, setQuizStatus } from '../services/data';
import { callFn } from '../services/firebase';
import { Bilingual, Loadable, useLoad } from '../components/ui';
import { ask, Notice } from '../components/feedback';

const STATUS = { draft: ['waiting for approval', 'review'], approved: ['approved', 'published'], off: ['switched off', 'removed'] };
const CHAMPION_STATUS = { pending: ['photo waiting for your OK', 'review'], approved: ['photo and Instagram shown', 'published'], hidden: ['hidden', 'removed'], none: ['no champion', 'draft'], removed: ['account deleted', 'removed'] };
const LETTERS = ['A', 'B', 'C', 'D'];
const LOW_DAYS = 7;
const both = () => ({ en: '', hi: '' });
const blank = () => ({ id: '', q: both(), options: LETTERS.map(both), answer: 0, fact: both(), source: '', itemId: '', topic: '', status: 'draft', usedOn: null });

function QuestionForm({ initial, mayApprove, onDone }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setV(x => ({ ...x, [key]: value }));
  const problems = quizProblems(v);
  const save = async status => {
    setBusy(true);
    try {
      await saveQuizQuestions([{ ...v, id: v.id || newQuizId(), status }]);
      onDone(status === 'approved' ? 'Saved and approved.' : 'Saved. It is used only after a master or super admin approves it.');
    } catch (e) {
      setError(`Not saved: ${e.message}`);
      setBusy(false);
    }
  };
  return (
    <div className="card form">
      <h2>{initial.id ? 'Edit question' : 'Add a question'}</h2>
      <Bilingual label="Question" value={v.q} onChange={value => set('q', value)} required />
      {v.options.map((option, i) => (
        <div key={LETTERS[i]}>
          <Bilingual label={`Option ${LETTERS[i]}`} value={option} onChange={value => set('options', v.options.map((o, k) => (k === i ? value : o)))} required />
        </div>
      ))}
      <div className="grid2">
        <div className="field">
          <label>Correct answer *</label>
          <select value={v.answer} onChange={e => set('answer', Number(e.target.value))}>
            {v.options.map((o, i) => (
              <option key={LETTERS[i]} value={i}>
                {LETTERS[i]}
                {o.en ? `: ${o.en}` : ''}
              </option>
            ))}
          </select>
          <p className="muted small">Every player sees the options in a different order.</p>
        </div>
        <div className="field">
          <label>Source *</label>
          <input value={v.source} placeholder="Book, record or web address that gives the answer" onChange={e => set('source', e.target.value)} />
        </div>
      </div>
      <Bilingual label="Short fact shown after the quiz (optional)" value={v.fact ?? both()} onChange={value => set('fact', value)} multiline />
      <div className="field">
        <label>App page for "Read the story" (optional)</label>
        <input value={v.itemId ?? ''} placeholder="Item id from App items, e.g. h-rezangla" onChange={e => set('itemId', e.target.value.trim())} />
      </div>
      {problems.length ? (
        <ul className="checks">
          {problems.map(p => (
            <li key={p} className="no">
              ✗ {p}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="row">
        {mayApprove ? (
          <button className="btn primary" disabled={busy || problems.length > 0} onClick={() => save('approved')}>
            Save and approve
          </button>
        ) : null}
        <button className={mayApprove ? 'btn' : 'btn primary'} disabled={busy || problems.length > 0} onClick={() => save('draft')}>
          Save for approval
        </button>
        <button className="btn ghost" onClick={() => onDone(null)}>
          Cancel
        </button>
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

// The newest champion: name, photo and Instagram are opened only on request, then approved or hidden.
function ChampionCard({ champions, mayApprove, onChange }) {
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const latest = champions[0];
  const [label, pill] = CHAMPION_STATUS[latest.status] ?? [latest.status, 'draft'];
  const run = async decision => {
    if (decision === 'hide' && !(await ask(`Hide ${latest.name || 'this player'}? Their name, photo and Instagram leave the quiz page at once, and they cannot be champion again unless you approve them here.`))) return;
    setBusy(true);
    setError(null);
    try {
      const reply = await callFn('reviewQuizChampion', { date: latest.date, decision });
      if (decision === 'view') setView(reply);
      else {
        setView(null);
        onChange(decision === 'approve' ? 'The photo and Instagram are now on the quiz page.' : 'Hidden from the quiz page.');
      }
    } catch (e) {
      setError(`Not done: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <p>
        <b>{latest.name || 'No player agreed to be shown'}</b> · quiz of {latest.date} <span className={`pill pill-${pill}`}>{label}</span>
      </p>
      {view ? (
        <div className="row wrap">
          {view.photo ? <img src={`data:image/jpeg;base64,${view.photo}`} alt={`${view.name}, profile photo`} width="120" height="120" style={{ borderRadius: 60, objectFit: 'cover' }} /> : <span className="muted">No profile photo</span>}
          <div>
            <b>{view.name}</b>
            <div>
              {view.instagram ? (
                <a href={`https://www.instagram.com/${view.instagram}/`} target="_blank" rel="noreferrer">
                  @{view.instagram}
                </a>
              ) : (
                <span className="muted">No Instagram added</span>
              )}
            </div>
            {view.agreed ? null : <p className="error">This person has switched off being shown.</p>}
          </div>
        </div>
      ) : null}
      {mayApprove && latest.uid ? (
        <div className="row wrap">
          {view ? (
            <>
              <button className="btn primary" disabled={busy || !view.agreed} onClick={() => run('approve')}>
                Show photo and Instagram
              </button>
              <button className="btn danger" disabled={busy} onClick={() => run('hide')}>
                Hide this person
              </button>
            </>
          ) : (
            <button className="btn" disabled={busy} onClick={() => run('view')}>
              Check photo and Instagram
            </button>
          )}
        </div>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </>
  );
}

export default function QuizPage() {
  const { admin } = useSession();
  const mayEdit = can.edit(admin.role);
  const mayApprove = can.publish(admin.role);
  const questions = useLoad(listQuizQuestions);
  const champions = useLoad(listChampions);
  const [editing, setEditing] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const all = useMemo(() => {
    const order = { draft: 0, approved: 1, off: 2 };
    return [...(questions.data ?? [])].sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || a.id.localeCompare(b.id));
  }, [questions.data]);
  const needle = q.trim().toLowerCase();
  const shown = all.filter(x => (!status || x.status === status) && (!needle || JSON.stringify([x.q, x.options, x.topic]).toLowerCase().includes(needle)));
  const drafts = shown.filter(x => x.status === 'draft' && !quizProblems(x).length);
  const approved = all.filter(x => x.status === 'approved');
  const daysLeft = Math.floor(approved.filter(x => !x.usedOn).length / 5);

  const act = async (work, message) => {
    setBusy(true);
    try {
      const text = await work();
      setFlash(text ?? message);
      questions.reload();
    } catch (e) {
      setFlash(`Not done: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const addStarter = () =>
    act(async () => {
      const { STARTER_QUESTIONS } = await import('../data/quizStarter');
      const have = new Set(all.map(x => x.id));
      const fresh = STARTER_QUESTIONS.filter(x => !have.has(x.id));
      if (!fresh.length) return 'All starter questions are already in the list.';
      await saveQuizQuestions(fresh.map(x => ({ ...x, status: 'draft' })), 'Starter questions');
      return `Added ${fresh.length} questions. Read them below and approve the ones you want.`;
    });
  const approveShown = async () => {
    if (!(await ask(`Approve the ${drafts.length} waiting questions in this list? Please read them first: players will see them as facts.`))) return;
    act(() => setQuizStatus(drafts.map(x => x.id), 'approved'), `Approved ${drafts.length} questions.`);
  };
  const remove = async x => {
    if (!(await ask(`Delete this question for good? "${x.q?.en}" To only stop using it, choose Switch off.`))) return;
    act(() => removeQuizQuestion(x.id), 'Deleted.');
  };
  const done = message => {
    setEditing(null);
    if (message) setFlash(message);
    questions.reload();
  };

  return (
    <>
      <div className="row between">
        <h1>Daily quiz</h1>
        {mayEdit ? (
          <div className="row wrap">
            <button className="btn" disabled={busy || !questions.data} onClick={addStarter}>
              Add starter questions
            </button>
            <button className="btn primary" onClick={() => setEditing(blank())}>
              Add question
            </button>
          </div>
        ) : null}
      </div>
      <p className="muted">Every morning at 8 the app opens a new quiz with 5 approved questions. Questions not used yet go first. Keep every question about the Yadav community, with a source.</p>
      <Notice text={flash} />
      {questions.data && approved.length < 5 ? <p className="error">The quiz is closed: it needs at least 5 approved questions (now {approved.length}).</p> : null}
      {questions.data && approved.length >= 5 && daysLeft < LOW_DAYS ? <p className="error">New questions are left for {daysLeft} days only. After that, older questions are asked again.</p> : null}

      <div className="tiles">
        <div className="tile">
          <b>{approved.length}</b>
          <span>Approved questions</span>
        </div>
        <div className="tile">
          <b>{all.filter(x => x.status === 'draft').length}</b>
          <span>Waiting for approval</span>
        </div>
        <div className="tile">
          <b>{daysLeft}</b>
          <span>Days of new questions left</span>
        </div>
      </div>

      <div className="card">
        <h2>Latest champion</h2>
        <Loadable state={champions} empty="No champion yet. The first one is named at 8 am, the morning after the first quiz.">
          {list => (
            <ChampionCard
              key={list[0]?.date}
              champions={list}
              mayApprove={mayApprove}
              onChange={message => {
                setFlash(message);
                champions.reload();
              }}
            />
          )}
        </Loadable>
      </div>

      {editing ? <QuestionForm key={editing.id} initial={editing} mayApprove={mayApprove} onDone={done} /> : null}

      <div className="card">
        <div className="filters">
          <input placeholder="Search questions" value={q} onChange={e => setQ(e.target.value)} />
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All questions</option>
            <option value="draft">Waiting for approval</option>
            <option value="approved">Approved</option>
            <option value="off">Switched off</option>
          </select>
          {mayApprove && drafts.length ? (
            <button className="btn" disabled={busy} onClick={approveShown}>
              Approve all {drafts.length} in this list
            </button>
          ) : null}
        </div>
        <Loadable state={questions} empty={'No questions yet. Press "Add starter questions" to begin with about 100 ready questions.'}>
          {() =>
            shown.length ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Correct answer</th>
                    <th>Other options</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {shown.map(x => (
                    <tr key={x.id}>
                      <td>
                        <b>{x.q?.en}</b>
                        <div className="muted small">{x.q?.hi}</div>
                        <div className="muted small">{x.source}</div>
                      </td>
                      <td>
                        {x.options?.[x.answer]?.en}
                        <div className="muted small">{x.options?.[x.answer]?.hi}</div>
                      </td>
                      <td className="small">{(x.options ?? []).filter((_, i) => i !== x.answer).map(o => o.en).join(', ')}</td>
                      <td>
                        <span className={`pill pill-${STATUS[x.status]?.[1] ?? 'draft'}`}>{STATUS[x.status]?.[0] ?? x.status}</span>
                        {x.usedOn ? <div className="muted small">last asked {x.usedOn}</div> : null}
                      </td>
                      <td className="actions">
                        {mayApprove ? (
                          <button className="btn small" disabled={busy} onClick={() => act(() => setQuizStatus([x.id], x.status === 'approved' ? 'off' : 'approved'), x.status === 'approved' ? 'Switched off.' : 'Approved.')}>
                            {x.status === 'approved' ? 'Switch off' : 'Approve'}
                          </button>
                        ) : null}
                        {mayEdit ? (
                          <button
                            className="btn small ghost"
                            onClick={() => {
                              setEditing({ ...blank(), ...x });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}>
                            Edit
                          </button>
                        ) : null}
                        {mayApprove ? (
                          <button className="btn small danger" disabled={busy} onClick={() => remove(x)}>
                            Delete
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted">No question matches this search.</p>
            )
          }
        </Loadable>
      </div>
    </>
  );
}
