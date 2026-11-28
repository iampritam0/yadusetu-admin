// Public member check, opened by the QR code on a member's ID card in the app:
//   https://iampritam0.github.io/yadusetu-admin/verify/VYP-26-HZYKZK
// No sign-in. Reads one public card (memberCards/{memberId}, written by the syncMemberCard Cloud
// Function) straight from the Parishad's records, so a forged card shows "not a valid member".
// Only what the card itself shows is public: name, number, confirmed post, district/state, since.
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { usePanelBrand } from '../services/brand';

const LEVELS = { village: ['ग्राम', 'Village'], block: ['ब्लॉक', 'Block'], district: ['ज़िला', 'District'], state: ['प्रदेश', 'State'], national: ['राष्ट्रीय', 'National'] };
const POSTS = {
  president: ['अध्यक्ष', 'President'],
  vicePresident: ['उपाध्यक्ष', 'Vice President'],
  generalSecretary: ['महासचिव', 'General Secretary'],
  secretary: ['सचिव', 'Secretary'],
  treasurer: ['कोषाध्यक्ष', 'Treasurer'],
  orgSecretary: ['संगठन मंत्री', 'Organisation Secretary'],
  mediaIncharge: ['मीडिया प्रभारी', 'Media In-charge'],
  youthPresident: ['युवा मोर्चा अध्यक्ष', 'Youth Wing President'],
  womenPresident: ['महिला मोर्चा अध्यक्ष', 'Women Wing President'],
};
const VALID_ID = /^VYP-\d{2}-[0-9A-Z]{6}$/;
const toDate = ts => (ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null);

export default function VerifyPage({ memberId }) {
  const brand = usePanelBrand();
  const id = decodeURIComponent(memberId ?? '').trim().toUpperCase();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    if (!VALID_ID.test(id) || !db) {
      setState({ loading: false, card: null });
      return;
    }
    getDoc(doc(db, 'memberCards', id))
      .then(snap => setState({ loading: false, card: snap.exists() ? snap.data() : null, checkedAt: new Date() }))
      .catch(() => setState({ loading: false, error: true }));
  }, [id]);

  const { loading, card, error, checkedAt } = state;
  const level = card?.postLevel && LEVELS[card.postLevel];
  const post = card?.post && POSTS[card.post];
  const since = toDate(card?.since);

  return (
    <div className="verify">
      <div className="verify-card">
        <div className="verify-head">
          <img src={brand.logo} alt="" className="verify-logo" />
          <div>
            <b className="verify-org-hi">विश्व यादव परिषद</b>
            <span className="verify-org-en">VISHWA YADAV PARISHAD</span>
          </div>
        </div>
        <div className="verify-tricolour">
          <span />
          <span />
          <span />
        </div>
        <p className="verify-kicker">सदस्य सत्यापन · Member verification</p>

        {loading ? (
          <p className="verify-wait">Checking the Parishad's records…</p>
        ) : error ? (
          <div className="verify-result verify-bad">
            <span className="verify-icon">!</span>
            <b>Could not check right now</b>
            <span>Check your internet and open the link again.</span>
          </div>
        ) : card && card.status === 'active' ? (
          <>
            <div className="verify-result verify-ok">
              <span className="verify-icon">✓</span>
              <b>सत्यापित सदस्य · Verified member</b>
            </div>
            <dl className="verify-details">
              <dt>नाम / Name</dt>
              <dd className="verify-name">{card.name}</dd>
              <dt>सदस्य संख्या / Member No.</dt>
              <dd className="verify-id">{card.memberId}</dd>
              {level && post ? (
                <>
                  <dt>पद / Post</dt>
                  <dd className="verify-post">
                    {level[0]} {post[0]} · {level[1]} {post[1]}
                  </dd>
                </>
              ) : (
                <>
                  <dt>सदस्यता / Membership</dt>
                  <dd>सदस्य · Member</dd>
                </>
              )}
              <dt>क्षेत्र / Area</dt>
              <dd>{[card.district, card.state].filter(Boolean).join(', ') || '—'}</dd>
              {since ? (
                <>
                  <dt>सदस्य कब से / Member since</dt>
                  <dd>{since.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
                </>
              ) : null}
            </dl>
          </>
        ) : (
          <div className="verify-result verify-bad">
            <span className="verify-icon">✕</span>
            <b>मान्य सदस्य नहीं · Not a valid member</b>
            <span>{id ? `No current member has the number ${id}.` : 'This link has no member number.'} The card may be fake, or the membership has ended.</span>
          </div>
        )}

        <p className="verify-foot">
          {checkedAt ? `Checked live from the Parishad's records, ${checkedAt.toLocaleString('en-IN')}.` : 'Checked live from the Parishad’s records.'} Personal details such as the mobile number are never shown.
        </p>
      </div>
      <p className="made">
        Made in India with <span className="heart">♥</span>
      </p>
    </div>
  );
}
