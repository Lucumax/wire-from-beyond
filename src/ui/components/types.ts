// Props shared by every section component. FROZEN after wire-desk task 1.
import type { Dispatch } from 'react';
import type { DeskAction, DeskState } from '../state/desk';

export interface SectionProps {
  state: DeskState;
  dispatch: Dispatch<DeskAction>;
}
