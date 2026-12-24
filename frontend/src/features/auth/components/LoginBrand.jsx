import { FileText, LayoutDashboard, MessageSquare } from 'lucide-react';

const POINTS = [
  [LayoutDashboard, 'Portfolio editor', 'Change the public site without a new deploy.'],
  [FileText, 'Resume builder', 'Edit the resume that visitors download.'],
  [MessageSquare, 'Messages', 'Read what people send from the contact form.'],
];

/**
 * The blue brand side of the login page: a full panel on wide screens, a short header on phones.
 * LoginOpening draws it again (`still`) as the door that slides away. Styles: ../LoginPage.css.
 */
export default function LoginBrand({ still = false }) {
  return (
    <aside className={`lb${still ? ' is-still' : ''}`}>
      <div className="lb-art" aria-hidden="true"><i /><i /></div>
      <div className="lb-in">
        <div className="lb-id">
          <span className="lb-logo" aria-hidden="true"><b>SB</b></span>
          <div>
            <strong>Shivakumar Bommineni</strong>
            <span>Full Stack Developer</span>
          </div>
        </div>
        <h2>
          <span><i>My portfolio,</i></span> <span><i>run from one place.</i></span>
        </h2>
        <p>The private workspace behind this site, where the content, resume and messages are managed.</p>
        <ul>
          {POINTS.map(([Icon, title, text], i) => (
            <li key={title} style={{ '--n': i }}>
              <span className="lb-icon"><Icon size={19} aria-hidden="true" /></span>
              <div><b>{title}</b><small>{text}</small></div>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
