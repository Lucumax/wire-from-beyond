import { UI } from '../strings';
import type { SectionProps } from './types';

export function Emblem() {
  return (
    <svg className="emblem" viewBox="0 0 140 56" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3v52M5 9h18M8 16h12" />
      <path d="M23 11C48 12 62 40 94 41c24 1 36-11 29-22-5-8-18-7-19 2" />
      <path d="M112 9l-9 12 14 2" strokeWidth="1.5" />
      <circle cx="5" cy="9" r="1.2" fill="currentColor" />
      <circle cx="23" cy="9" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function ThemeToggle({ state, dispatch }: SectionProps) {
  const toLight = state.theme === 'dark';
  return (
    <button type="button" className="quiet-button theme-toggle" onClick={() => dispatch({ type: 'toggleTheme' })} aria-pressed={state.theme === 'dark'}>
      {toLight ? (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="10" cy="10" r="3.4" />
          <path d="M10 1.6v2M10 16.4v2m8.4-8.4h-2M3.6 10h-2m14.3-5.9-1.4 1.4m-9 9-1.4 1.4m11.8 0-1.4-1.4m-9-9L4.1 4.1" />
        </svg>
      ) : (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
          <path d="M16.9 12.1a7.4 7.4 0 1 1-9-9 7 7 0 0 0 9 9Z" />
        </svg>
      )}
      <span className="label-long">{toLight ? UI.themeToLight : UI.themeToDark}</span>
    </button>
  );
}

export function AboutRun({ replay = false }: { replay?: boolean }) {
  const labels = UI.runLabels.map(([label, sentence]) =>
    label === 'RUN: LIVE' && replay ? ([UI.replayLabel, UI.replaySentence] as const) : ([label, sentence] as const),
  );
  return (
    <details className="about">
      <summary className="quiet-button">{UI.aboutRun}</summary>
      <div className="about-body">
        <dl>
          {labels.map(([label, sentence]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{sentence}</dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  );
}

export function Header(props: SectionProps) {
  const { dispatch } = props;
  return (
    <>
      <header className="masthead">
        <div className="brand">
          <Emblem />
          <h1>{UI.productName}</h1>
        </div>
        <div className="desk-controls">
          <ThemeToggle {...props} />
          <i aria-hidden="true" />
          <AboutRun replay={props.state.replay !== null} />
          <i aria-hidden="true" />
          <button type="button" className="quiet-button" aria-expanded={props.state.tableOpen} aria-controls="table-view" onClick={() => dispatch({ type: 'toggleTable' })}>
            Table view
          </button>
          <i aria-hidden="true" />
          <button type="button" className="quiet-button" aria-haspopup="dialog" onClick={() => dispatch({ type: 'openCaseList' })}>
            {UI.changeCase}
          </button>
        </div>
      </header>
      <div className="subhead">
        <p className="subtitle">{UI.subtitle}</p>
      </div>
    </>
  );
}
