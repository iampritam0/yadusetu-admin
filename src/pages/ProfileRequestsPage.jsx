import { Tr } from "../i18n";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../App";
import { can, listProfileRequests, resolveProfileRequest } from "../services/data";
import { Loadable, useLoad, when } from "../components/ui";
import { ask, Notice } from "../components/feedback";

// "Add your profile" requests sent from the app (people directory, Phase 3, 12 Dec 2026).
// Creators need 10,000+ followers: open their Instagram or YouTube and check the count yourself
// (the app never reads Instagram). Officers need a proof link that names them and their post.
// "Create draft" opens a personality draft filled in from the request; it is published through
// the normal review, then "Mark live" tells the person their profile is up.

const KINDS = {
  influencers: "Instagram creator",
  youtubers: "YouTuber",
  civilServants: "IAS, IPS or officer",
  athletes: "Sportsperson",
  actors: "Artist or actor",
  entrepreneurs: "Entrepreneur",
  socialWorkers: "Social worker",
  politicians: "Public representative",
};
const TABS = [
  ["pending", "Waiting"],
  ["drafted", "Draft made"],
  ["live", "Live"],
  ["rejected", "Turned down"],
];
const MIN_FOLLOWERS = 10000;

function draftLink(r) {
  const f = r.form;
  const links = [
    f.proofLink ? { title: `${f.name}: public page`, url: f.proofLink } : null,
    f.instagram ? { title: `${f.name} on Instagram`, url: f.instagram, publisher: "Instagram" } : null,
    f.youtube ? { title: `${f.name} on YouTube`, url: f.youtube, publisher: "YouTube" } : null,
  ].filter(Boolean);
  return `/content/new?${new URLSearchParams({
    module: "personalities",
    category: f.category,
    status: "living",
    title: f.name ?? "",
    role: f.role ?? "",
    about: f.about ?? "",
    links: JSON.stringify(links),
  })}`;
}

export default function ProfileRequestsPage() {
  const { admin } = useSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState("pending");
  const [message, setMessage] = useState(null);
  const state = useLoad(listProfileRequests);

  const act = async (r, status, extra) => {
    await resolveProfileRequest(r.id, status, extra);
    state.reload();
  };
  const reject = async (r) => {
    const note = window.prompt(
      "Why is this not accepted? The person sees this note in the app.",
      r.form.category === "influencers" || r.form.category === "youtubers"
        ? `Profiles are open from ${MIN_FOLLOWERS.toLocaleString("en-IN")} followers.`
        : "We could not confirm the details from the proof link.",
    );
    if (note === null) return;
    await act(r, "rejected", { note });
    setMessage(`${r.form.name}: turned down.`);
  };
  const draft = async (r) => {
    await act(r, "drafted", { note: "" });
    navigate(draftLink(r));
  };
  const live = async (r) => {
    if (!(await ask(`Is ${r.form.name}'s profile published in the app?`))) return;
    await act(r, "live", { note: "" });
    setMessage(`${r.form.name} now sees "Your profile is live".`);
  };

  return (
    <>
      <h1>
        <Tr>Profile requests</Tr>
      </h1>
      <p className="muted">
        People who asked to be listed from the app's "Add your profile" form, with their consent. Check
        the links yourself: creators need {MIN_FOLLOWERS.toLocaleString("en-IN")}+ followers, officers a
        page that names them and their post. Add a photo only with the person's permission.
      </p>
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? "tab on" : "tab"} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      <Notice text={message} />
      <Loadable state={state} empty="No requests yet.">
        {(requests) => {
          const list = requests.filter((r) => (r.status ?? "pending") === tab);
          if (!list.length) return <p className="empty">Nothing in this tab.</p>;
          return list.map((r) => {
            const f = r.form;
            const creator = f.category === "influencers" || f.category === "youtubers";
            const lowFollowers = creator && Number(f.followers ?? 0) < MIN_FOLLOWERS;
            return (
              <div key={r.id} className="card report">
                <div className="row between">
                  <b>{f.name}</b>
                  <span className="muted small">{when(r.updatedAt)}</span>
                </div>
                <p className="small">
                  {KINDS[f.category] ?? f.category} · {f.role} · {[f.district, f.state].filter(Boolean).join(", ")}
                </p>
                <p>{f.about}</p>
                <p className="small">
                  {f.instagram ? (
                    <a href={f.instagram} target="_blank" rel="noreferrer">
                      Instagram
                    </a>
                  ) : null}
                  {f.youtube ? (
                    <>
                      {" · "}
                      <a href={f.youtube} target="_blank" rel="noreferrer">
                        YouTube
                      </a>
                    </>
                  ) : null}
                  {f.proofLink ? (
                    <>
                      {" · "}
                      <a href={f.proofLink} target="_blank" rel="noreferrer">
                        Proof link
                      </a>
                    </>
                  ) : null}
                  {creator ? ` · says ${Number(f.followers ?? 0).toLocaleString("en-IN")} followers` : ""}
                </p>
                {lowFollowers ? <p className="small error">Below {MIN_FOLLOWERS.toLocaleString("en-IN")} followers.</p> : null}
                {creator ? <p className="small muted">Open the profile and check the follower count before approving.</p> : null}
                {r.reviewNote ? <p className="small muted">Note: {r.reviewNote}</p> : null}
                {can.edit(admin.role) ? (
                  <div className="row">
                    {tab === "pending" || tab === "rejected" ? (
                      <button className="btn small" onClick={() => draft(r)}>
                        Create draft
                      </button>
                    ) : null}
                    {tab === "drafted" && can.publish(admin.role) ? (
                      <button className="btn small" onClick={() => live(r)}>
                        Mark live
                      </button>
                    ) : null}
                    {tab !== "rejected" ? (
                      <button className="btn ghost small" onClick={() => reject(r)}>
                        Turn down
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          });
        }}
      </Loadable>
    </>
  );
}
