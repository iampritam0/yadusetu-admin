// Posts and Live: what the app shows in Updates → Posts. A post is text with up to 5 photos or a
// YouTube video. Live puts a red LIVE banner on the app's Home and Updates screens and plays the
// YouTube live stream inside the app. Masters and super admins publish (updates/* rules).
import { useLayoutEffect, useRef, useState } from 'react';
import { Tr } from '../i18n';
import { useSession } from '../App';
import { MAX_POSTS, can, endLive, getPostsDoc, removePost, savePost, startLive, uploadHomeImage, youtubeId } from '../services/data';
import { Bilingual, Loadable, useLoad, when } from '../components/ui';
import { ask, Notice } from '../components/feedback';
import PhonePreview from '../components/PhonePreview';
import logo from '../assets/logo.png';

const MAX_PHOTOS = 5;
const TEXT_LIMIT = 1500;
const blankPost = () => ({ id: null, text: { en: '', hi: '' }, images: [], video: '', sourceName: '', sourceUrl: '' });
const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export function postProblems(post) {
  const problems = [];
  const hasText = post.text.en.trim() || post.text.hi.trim();
  if (!hasText && post.images.length === 0 && !post.video.trim()) problems.push('Write something, add a photo or a video');
  if (post.text.en.length > TEXT_LIMIT || post.text.hi.length > TEXT_LIMIT) problems.push(`Text is longer than ${TEXT_LIMIT} characters`);
  if (post.video.trim() && !youtubeId(post.video)) problems.push('Video must be a YouTube link');
  if (post.video.trim() && post.images.length) problems.push('Choose photos or a video, not both');
  const name = (post.sourceName ?? '').trim();
  const url = (post.sourceUrl ?? '').trim();
  if (name && !/^https:\/\/\S+$/.test(url)) problems.push('Original post link must start with https://');
  if (url && !name) problems.push('Write whose post this is (organisation name)');
  return problems;
}

// The post as the app's Updates → Posts card draws it (app/src/components/posts/PostCard.jsx):
// logo and name, "From …", text folded after 4 lines with Read more, square photos that swipe
// (1/N), or the YouTube picture with a red play button, and the link to the original post.
const POST_WORDS = {
  en: { from: name => `From ${name}`, now: 'Just now', more: 'Read more', less: 'Read less', original: name => `See the original post by ${name}` },
  hi: { from: name => `${name} से`, now: 'अभी', more: 'और पढ़ें', less: 'कम पढ़ें', original: name => `${name} की मूल पोस्ट देखें` },
};
export function PostPreview({ post, lang }) {
  const w = POST_WORDS[lang];
  const text = (post.text[lang] || post.text.en || post.text.hi || '').trim();
  const id = youtubeId(post.video);
  const name = (post.sourceName ?? '').trim();
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [folds, setFolds] = useState(false);
  const ref = useRef(null);
  const shown = Math.min(page, Math.max(0, post.images.length - 1));
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !open) setFolds(el.scrollHeight > el.clientHeight + 1);
  }, [text, open]);
  if (!text && !post.images.length && !id) return <p className="muted small">Write the post to see it here.</p>;
  return (
    <div className="pp-card">
      <div className="pp-head">
        <span className="pp-avatar">
          <img src={logo} alt="" />
        </span>
        <div>
          <b>YaduSetu</b>
          <div className="pp-meta">{name ? `${w.from(name)} · ` : ''}{w.now}</div>
        </div>
      </div>
      {text ? (
        <>
          <p ref={ref} className={`pp-text ${open ? '' : 'folded'}`}>{text}</p>
          {folds || open ? (
            <button type="button" className="pp-more" onClick={() => setOpen(o => !o)}>
              {open ? w.less : w.more}
            </button>
          ) : null}
        </>
      ) : null}
      {post.images.length ? (
        <div className="pp-photo" style={{ '--bg': `url("${post.images[shown]}")` }}>
          <img src={post.images[shown]} alt="" />
          {post.images.length > 1 ? (
            <>
              <span className="pp-count">{shown + 1}/{post.images.length}</span>
              <button type="button" className="pp-nav prev" disabled={shown === 0} onClick={() => setPage(shown - 1)} aria-label="Previous photo">‹</button>
              <button type="button" className="pp-nav next" disabled={shown === post.images.length - 1} onClick={() => setPage(shown + 1)} aria-label="Next photo">›</button>
            </>
          ) : null}
        </div>
      ) : id ? (
        <div className="pp-video">
          <img src={thumb(id)} alt="" />
          <span className="pp-play">▶</span>
        </div>
      ) : null}
      {name ? <div className="pp-original">↗ {w.original(name)}</div> : !post.images.length && !id ? <div style={{ height: 10 }} /> : null}
    </div>
  );
}

function LiveCard({ live, onChange, mayPublish }) {
  const [link, setLink] = useState('');
  const [title, setTitle] = useState({ en: '', hi: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const id = youtubeId(link);
  const problems = [!id && 'Paste the YouTube live link', (!title.en.trim() || !title.hi.trim()) && 'Title in Hindi and English'].filter(Boolean);

  const go = async () => {
    if (!await ask('Go live now? Everyone sees a red LIVE banner in the app, and it is added to the notification inbox.')) return;
    setBusy(true);
    try {
      await startLive({ youtubeId: id, title: { en: title.en.trim(), hi: title.hi.trim() } });
      setLink('');
      setTitle({ en: '', hi: '' });
      setMessage('You are live in the app. Open apps show it within 5 minutes, and right away when someone opens the app.');
      onChange();
    } catch (e) {
      setMessage(`Not started: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const end = async () => {
    if (!await ask('End the live in the app? The LIVE banner goes away.', { confirmLabel: 'End live', danger: true })) return;
    const keepAsPost = await ask('Save the recording in Posts, so people who missed it can watch it?', { confirmLabel: 'Save to Posts', danger: false });
    setBusy(true);
    try {
      await endLive({ keepAsPost });
      setMessage(keepAsPost ? 'Live ended. The recording is now in Posts.' : 'Live ended.');
      onChange();
    } catch (e) {
      setMessage(`Not ended: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  if (live) {
    return (
      <div className="card live-card on">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="live-badge">● LIVE</span>
          <span className="muted small">Started {when(live.startedAt)}</span>
        </div>
        <div className="live-now">
          <img src={thumb(live.youtubeId)} alt="" />
          <div>
            <b>{live.title.en}</b>
            <div className="muted">{live.title.hi}</div>
            <a className="small" href={`https://www.youtube.com/watch?v=${live.youtubeId}`} target="_blank" rel="noreferrer">Open on YouTube</a>
          </div>
        </div>
        {mayPublish ? <button className="btn danger" disabled={busy} onClick={end}>{busy ? 'Ending…' : 'End live'}</button> : null}
        <Notice text={message} />
      </div>
    );
  }
  return (
    <fieldset className="card form live-card" disabled={!mayPublish || busy}>
      <h2>Go live</h2>
      <ol className="muted small steps">
        <li>Start the live on YouTube (laptop: YouTube Studio → Go live; phone: YouTube app → Create → Go live).</li>
        <li>Copy the live video's link (Share → Copy link) and paste it below.</li>
        <li>Press Go live. The app shows a red LIVE banner and plays it inside the app.</li>
      </ol>
      <div className="field">
        <label>YouTube live link *</label>
        <input value={link} placeholder="https://youtube.com/live/…  or  https://youtu.be/…" onChange={e => setLink(e.target.value)} />
      </div>
      {id ? <img className="live-thumb" src={thumb(id)} alt="" /> : null}
      <Bilingual label="Title (what is happening)" value={title} onChange={setTitle} required />
      {problems.length && link ? <ul className="checks">{problems.map(p => <li key={p} className="no">✗ {p}</li>)}</ul> : null}
      <button className="btn primary" disabled={problems.length > 0} onClick={go}>{busy ? 'Starting…' : '● Go live'}</button>
      <Notice text={message} />
    </fieldset>
  );
}

function PhotoPicker({ images, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const pick = async e => {
    const files = [...(e.target.files ?? [])].slice(0, MAX_PHOTOS - images.length);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setError(null);
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadHomeImage(file));
      onChange([...images, ...urls]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const move = (i, step) => {
    const next = [...images];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    onChange(next);
  };
  return (
    <div className="field">
      <label>Photos (up to {MAX_PHOTOS}; the first one shows big)</label>
      {images.length ? (
        <div className="post-photos">
          {images.map((url, i) => (
            <div key={url} className="post-photo">
              <img src={url} alt="" />
              <div className="row">
                <button type="button" className="btn small ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move left">←</button>
                <button type="button" className="btn small ghost" disabled={i === images.length - 1} onClick={() => move(i, 1)} aria-label="Move right">→</button>
                <button type="button" className="btn small ghost" onClick={() => onChange(images.filter(u => u !== url))} aria-label="Remove photo">✕</button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {images.length < MAX_PHOTOS ? (
        <label className="btn small" style={{ alignSelf: 'flex-start' }}>
          {busy ? 'Uploading…' : 'Add photos'}
          <input type="file" accept="image/*" multiple hidden disabled={busy} onChange={pick} />
        </label>
      ) : null}
      {error ? <span className="error small">{error}</span> : <span className="muted small">Big photos are shrunk before upload. Use photos you took or have permission to use.</span>}
    </div>
  );
}

export default function PostsPage() {
  const { admin } = useSession();
  const mayPublish = can.publish(admin.role);
  const state = useLoad(getPostsDoc);
  const [post, setPost] = useState(blankPost);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const problems = postProblems(post);
  const videoId = youtubeId(post.video);
  const set = (key, value) => setPost(p => ({ ...p, [key]: value }));

  const publish = async () => {
    setBusy(true);
    try {
      const old = post.id ? state.data.items.find(p => p.id === post.id) : null;
      await savePost({
        id: post.id ?? `p${Date.now().toString(36)}`,
        module: 'posts',
        type: 'post',
        text: { en: post.text.en.trim(), hi: post.text.hi.trim() },
        images: post.images,
        ...(videoId ? { youtubeId: videoId } : {}),
        ...(post.sourceName.trim() ? { source: { name: post.sourceName.trim(), url: post.sourceUrl.trim() } } : {}),
        date: old?.date ?? new Date().toISOString(),
      });
      setMessage(post.id ? 'Post updated in the app.' : 'Posted. Open apps show it within 5 minutes.');
      setPost(blankPost());
      state.reload();
    } catch (e) {
      setMessage(`Not posted: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const edit = p => {
    setPost({ id: p.id, text: { en: p.text?.en ?? '', hi: p.text?.hi ?? '' }, images: p.images ?? [], video: p.youtubeId ? `https://youtu.be/${p.youtubeId}` : '', sourceName: p.source?.name ?? '', sourceUrl: p.source?.url ?? '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async p => {
    if (!await ask('Remove this post from the app?', { confirmLabel: 'Remove' })) return;
    await removePost(p.id);
    state.reload();
  };

  return (
    <>
      <h1>
        <Tr>Posts & Live</Tr>
      </h1>
      <p className="muted">Shows in the app under Updates → Posts. Photos are stored by us; videos and live streams play from YouTube, which is free for any number of viewers.</p>
      {!mayPublish ? <p className="muted small">Only masters and super admins can post or go live.</p> : null}

      {state.data ? <LiveCard live={state.data.live} onChange={state.reload} mayPublish={mayPublish} /> : null}

      <div className="editor" style={{ marginTop: 16 }}>
        <fieldset className="card form" disabled={!mayPublish || busy}>
          <h2>{post.id ? 'Edit post' : 'New post'}</h2>
          <Bilingual label="Text" value={post.text} onChange={v => set('text', v)} multiline />
          <PhotoPicker images={post.images} onChange={v => set('images', v)} />
          <div className="field">
            <label>…or a video (YouTube link)</label>
            <input value={post.video} placeholder="https://youtu.be/…" onChange={e => set('video', e.target.value)} />
            <span className="muted small">Upload the video to YouTube (it can be Unlisted) and paste its link. It plays inside the app.</span>
          </div>
          {videoId ? <img className="live-thumb" src={thumb(videoId)} alt="" /> : null}
          <div className="grid2">
            <div className="field">
              <label>Shared from (optional)</label>
              <input value={post.sourceName} placeholder="e.g. Krishnavanshi Mahasabha" onChange={e => set('sourceName', e.target.value)} />
            </div>
            <div className="field">
              <label>Original post link</label>
              <input value={post.sourceUrl} placeholder="https://www.facebook.com/…" onChange={e => set('sourceUrl', e.target.value.trim())} />
            </div>
          </div>
          <span className="muted small">For a post taken from another organisation's Facebook or Instagram page. Share their photos only with their permission; the app names them and links to the original.</span>
        </fieldset>
        <div className="editor-rail">
          <PhonePreview title="How it looks in the app">{lang => <PostPreview post={post} lang={lang} />}</PhonePreview>
          {problems.length ? <ul className="checks">{problems.map(p => <li key={p} className="no">✗ {p}</li>)}</ul> : null}
          {mayPublish ? (
            <button className="btn primary" disabled={busy || problems.length > 0} onClick={publish}>
              {busy ? 'Posting…' : post.id ? 'Save changes' : 'Post to app'}
            </button>
          ) : null}
          {post.id ? <button className="btn ghost" onClick={() => setPost(blankPost())}>Cancel edit</button> : null}
          <Notice text={message} />
        </div>
      </div>

      <h2>In the app ({state.data?.items.length ?? 0} of {MAX_POSTS})</h2>
      <Loadable state={{ ...state, data: state.data?.items }} empty="No posts yet.">
        {items => (
          <table className="table">
            <thead>
              <tr>
                <th>Post</th>
                <th>Posted</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                      {p.images?.[0] || p.youtubeId ? <img className="post-row-img" src={p.images?.[0] ?? thumb(p.youtubeId)} alt="" /> : null}
                      <div>
                        <b>{p.text?.en || p.text?.hi || (p.youtubeId ? 'Video' : 'Photos')}</b>
                        <div className="muted small">
                          {p.source?.name ? `From ${p.source.name} · ` : ''}
                          {p.wasLive ? 'Live recording · ' : p.youtubeId ? 'Video · ' : ''}
                          {p.images?.length ? `${p.images.length} photo${p.images.length > 1 ? 's' : ''}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="small">{when(p.date)}</td>
                  <td>
                    {mayPublish ? (
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <button className="btn small" onClick={() => edit(p)}>Edit</button>
                        <button className="btn small danger" onClick={() => remove(p)}>Remove</button>
                      </div>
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
