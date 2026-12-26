export interface Rewrite {
  source: string;
  destination: string;
}
export function readRewrites(): Promise<Rewrite[]>;
export function rewrite(rules: Rewrite[], pathname: string): string | null;
export function addPageRule(path: string): Promise<void>;
