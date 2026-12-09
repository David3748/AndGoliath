import type { NextPage } from 'next';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { resumeData } from '../data/resume';
import { FaDownload, FaLinkedin, FaEnvelope, FaMapMarkerAlt, FaPhone } from '../components/comic/icons';
import SiteFrame from '../components/site/SiteFrame';
import c from '../components/comic/comic.module.css';
import r from '../styles/ComicResume.module.css';

const INITIAL_STOPWORDS = new Set(['of', 'the', 'and', 'at', 'for', 'de', 'a']);
const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !INITIAL_STOPWORDS.has(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const AVATAR_INKS = ['#B39DFF', '#FF79C6', '#8BE9FD', '#50FA7B', '#FFB86C'];
const SKILL_INKS: Record<string, string> = { languages: '#B39DFF', libraries: '#FF79C6', tools: '#8BE9FD', concepts: '#F1FA8C' };

// held frames, like the homepage's stepped poses
const onTwos = (t: number) => Math.round(t * 6) / 6;

const Avatar: React.FC<{ name: string; logo?: string; index: number }> = ({ name, logo, index }) => {
  const [failed, setFailed] = useState(false);
  const showLogo = logo && !failed;
  if (showLogo) {
    return (
      <div className={r.logo} aria-hidden>
        <img
          src={logo}
          alt=""
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  return (
    <div className={`${r.logo} ${r.initials}`} style={{ ['--ink-c' as string]: AVATAR_INKS[index % AVATAR_INKS.length] }} aria-hidden>
      {getInitials(name)}
    </div>
  );
};

// a small starburst medal for each honour
const Medal: React.FC<{ i: number }> = ({ i }) => {
  const inks = ['#F1FA8C', '#FF79C6', '#8BE9FD'];
  const pts = (R: number, r0: number) => Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2 - Math.PI / 2; const rr = k % 2 ? r0 : R; return `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
  return (
    <svg viewBox="-50 -50 100 100" className={r.medal} aria-hidden>
      <polygon points={pts(44, 34)} fill="#8BE9FD" opacity=".7" transform="translate(-3 2)" />
      <polygon points={pts(44, 34)} fill="#FF79C6" opacity=".6" transform="translate(3 -1)" />
      <polygon points={pts(44, 34)} fill={inks[i % 3]} stroke="#07080f" strokeWidth="3.5" strokeLinejoin="round" />
      <circle r="22" fill="#1A1D2E" stroke="#07080f" strokeWidth="3" />
      <text y="9" textAnchor="middle" className={r.medalNum}>{i + 1}</text>
    </svg>
  );
};

const Resume: NextPage = () => {
  return (
    <SiteFrame title="&Goliath | Resume" sky={{ kind: 'city', mood: 'haze', seed: 10, moonAt: [86, 14] }}>
      {/* Sticky sub-header with persistent download CTA */}
      <div className={r.bar}>
        <div className={`${c.wrap} ${r.barInner}`}>
          <span className={r.barName}>
            {resumeData.name} · {resumeData.title}
          </span>
          <a
            href="/DavidLieman.pdf"
            download="DavidLieman.pdf"
            className={r.pdf}
          >
            <FaDownload size={13} />
            <span>PDF</span>
          </a>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className={`${c.wrap} ${r.page}`}
      >
        <header className={r.hero}>
          <span className={c.kicker}>Issue #9 · Resume</span>
          <h1 className={r.name}>{resumeData.name}</h1>
          <p className={r.title}>{resumeData.title}</p>
          <div className={r.contact}>
            <a
              href={`mailto:${resumeData.contact.email}`}
            >
              <FaEnvelope /> {resumeData.contact.email}
            </a>
            <a
              href={`tel:${resumeData.contact.phone}`}
            >
              <FaPhone /> {resumeData.contact.phone}
            </a>
            <a
              href={`https://${resumeData.contact.linkedin}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaLinkedin /> LinkedIn
            </a>
            <span>
              <FaMapMarkerAlt /> {resumeData.contact.location}
            </span>
          </div>
        </header>

        {/* Consolidated skills row — one band, categorized inline */}
        <section className={`${c.panel} ${r.skills}`}>
          {Object.entries(resumeData.skills).map(([category, items]) => (
            <div key={category} className={r.skillRow} style={{ ['--ink-c' as string]: SKILL_INKS[category] || '#B39DFF' }}>
              <span className={r.skillCat}>
                {category}
              </span>
              <div className={r.chips}>
                {items.map((skill) => (
                  <span
                    key={skill}
                    className={r.chip}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>

        {resumeData.summary && (
          <section className={`${c.panel} ${r.summary}`}>
            <p>{resumeData.summary}</p>
          </section>
        )}

        <section className={r.section}>
          <h2 className={r.h2}><span>Experience</span></h2>
          <div className={r.track}>
            {resumeData.experience.map((exp, index) => (
              <motion.article
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, ease: onTwos }}
                className={`${c.panel} ${r.job}`}
                style={{ ['--ink-c' as string]: AVATAR_INKS[index % AVATAR_INKS.length] }}
              >
                <span className={r.period}>{exp.period}</span>
                <div className={r.jobHead}>
                  <Avatar name={exp.company} logo={exp.logo} index={index} />
                  <div className={r.jobTitles}>
                    <h3 className={r.org}>{exp.company}</h3>
                    <p className={r.role}>{exp.title}</p>
                  </div>
                </div>
                {exp.highlights.length > 0 && (
                  <ul className={r.bullets}>
                    {exp.highlights.map((highlight, i) => (
                      <li key={i}>{highlight}</li>
                    ))}
                  </ul>
                )}
              </motion.article>
            ))}
          </div>
        </section>

        <section className={r.section}>
          <h2 className={r.h2}><span>Education</span></h2>
          <div className={r.eduGrid}>
            {resumeData.education.map((edu, index) => (
              <motion.article
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, ease: onTwos }}
                className={`${c.panel} ${r.job} ${r.edu}`}
                style={{ ['--ink-c' as string]: AVATAR_INKS[(index + 2) % AVATAR_INKS.length] }}
              >
                <span className={r.period}>{edu.period}</span>
                <div className={r.jobHead}>
                  <Avatar name={edu.school} logo={edu.logo} index={index + 2} />
                  <div className={r.jobTitles}>
                    <h3 className={r.org}>{edu.school}</h3>
                    <p className={r.role}>{edu.degree}</p>
                    {(edu.location || edu.gpa) && (
                      <p className={r.meta}>
                        {edu.location && <span>{edu.location}</span>}
                        {edu.gpa && <span>GPA: {edu.gpa}</span>}
                      </p>
                    )}
                  </div>
                </div>
                <ul className={r.bullets}>
                  {edu.highlights.map((highlight, i) => (
                    <li key={i}>{highlight}</li>
                  ))}
                </ul>
              </motion.article>
            ))}
          </div>
        </section>

        <section className={r.section}>
          <h2 className={r.h2}><span>Projects</span></h2>
          <div className={r.eduGrid}>
            {resumeData.projects.map((proj, index) => (
              <motion.article
                key={proj.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, ease: onTwos }}
                className={`${c.panel} ${r.job} ${r.edu}`}
                style={{ ['--ink-c' as string]: AVATAR_INKS[(index + 1) % AVATAR_INKS.length] }}
              >
                <h3 className={r.org}>
                  {proj.link ? (
                    <a href={proj.link} target="_blank" rel="noopener noreferrer" className={r.projLink}>{proj.name} ↗</a>
                  ) : proj.name}
                </h3>
                <p className={r.role}>{proj.kind}</p>
                <ul className={r.bullets}>
                  {proj.highlights.map((highlight, i) => (
                    <li key={i}>{highlight}</li>
                  ))}
                </ul>
                <div className={`${r.chips} ${r.projTech}`}>
                  {proj.tech.map((t) => (
                    <span key={t} className={r.chip}>{t}</span>
                  ))}
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {resumeData.achievements && (
          <section className={r.section}>
            <h2 className={r.h2}><span>Honors &amp; Accomplishments</span></h2>
            <ul className={r.honors}>
              {resumeData.achievements.map((achievement, index) => (
                <li key={index} className={`${c.panel} ${r.honor}`}>
                  <Medal i={index} />
                  <span>{achievement}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </motion.div>
    </SiteFrame>
  );
};

export default Resume;
