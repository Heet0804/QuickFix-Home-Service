import { C, D } from '../lib/legal';

export default function LegalPage({ title }: { title: string }) {
  return (
    <>
      <link rel="stylesheet" href="/css/common/theme.css" />
      <main style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', fontFamily: 'system-ui, sans-serif', lineHeight: 1.7 }}>
        <div style={{ maxWidth: 720, margin: '0 auto', padding: '2rem 1.25rem' }}>
          <a href="/landing" style={{ color: 'var(--brand)', textDecoration: 'none' }}><span style={{ fontSize: '1.35em', fontWeight: 900, WebkitTextStroke: '1px currentColor', marginRight: '.4rem' }}>{'\u2190'}</span>Back to QuickFix</a>
          <h1 style={{ fontSize: '1.6rem', margin: '1rem 0 .2rem' }}>{title}</h1>
          <p style={{ opacity: .65 }}>Last updated: 26 December 2026</p>
          {D[title].map(line => (
            <p key={line} style={{ overflowWrap: 'anywhere' }}>
              {line === C ? <a href={C} target="_blank" rel="noopener" style={{ color: 'var(--brand)' }}>{C}</a> : line}
            </p>
          ))}
        </div>
      </main>
    </>
  );
}