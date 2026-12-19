import { Injectable, signal } from '@angular/core';

/** Where the site's source lives. The admin reads and commits content here. */
export const REPO = 'aaftabk-gt/aaftabk-gt.github.io';
export const BRANCH = 'main';
export const CONTENT_DIR = 'src/content';

const API = 'https://api.github.com';
const TOKEN_KEY = 'admin.github-token';

/** A content file as last read from GitHub. */
export interface RemoteFile {
  path: string;
  sha: string;
  text: string;
}

export interface Snapshot {
  /** Commit the files were read from. */
  commit: string;
  files: Map<string, RemoteFile>;
}

export type DeployState = 'queued' | 'building' | 'live' | 'failed' | 'unknown';

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message);
  }
}

/**
 * Talks to the GitHub REST API with a fine-grained personal access token that the owner
 * pastes in. The token stays in this browser (session or, if asked, local storage).
 */
@Injectable({ providedIn: 'root' })
export class GitHubService {
  readonly token = signal<string | null>(null);

  constructor() {
    try {
      this.token.set(sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY));
    } catch {
      // Storage unavailable (private mode, server): stay signed out.
    }
  }

  /** Checks the token can write to the repository, then keeps it. */
  async signIn(token: string, remember: boolean): Promise<void> {
    const repo = await this.request<{ permissions?: { push?: boolean } }>(`/repos/${REPO}`, {}, token);
    if (!repo.permissions?.push) {
      throw new GitHubError(
        `This token can read ${REPO} but not change it. Give it "Contents: Read and write" access.`,
      );
    }
    this.token.set(token);
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  }

  signOut(): void {
    this.token.set(null);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  /** Reads every content file from the latest commit on the branch, as one consistent snapshot. */
  async load(): Promise<Snapshot> {
    const commit = await this.headCommit();
    const blobs = await this.contentBlobs(commit);
    const files = new Map<string, RemoteFile>();
    await Promise.all(
      [...blobs].map(async ([path, sha]) => {
        const blob = await this.request<{ content: string }>(`/repos/${REPO}/git/blobs/${sha}`);
        files.set(path, { path, sha, text: decodeBase64(blob.content) });
      }),
    );
    return { commit, files };
  }

  /**
   * Commits the changed files in a single commit. Refuses (instead of overwriting) if any of
   * them changed on GitHub since they were loaded. Returns the new commit's SHA.
   */
  async commit(base: Snapshot, changes: { path: string; text: string }[], message: string): Promise<string> {
    const head = await this.headCommit();
    if (head !== base.commit) {
      const current = await this.contentBlobs(head);
      const clash = changes.find((c) => current.get(c.path) !== base.files.get(c.path)?.sha);
      if (clash) {
        throw new GitHubError(
          `${clash.path.split('/').pop()} was changed on GitHub after you opened the editor. ` +
            'Reload to get the latest version, then make your edits again.',
          409,
        );
      }
    }
    const { tree } = await this.request<{ tree: { sha: string } }>(`/repos/${REPO}/git/commits/${head}`);
    const newTree = await this.request<{ sha: string }>(`/repos/${REPO}/git/trees`, {
      method: 'POST',
      body: {
        base_tree: tree.sha,
        tree: changes.map((c) => ({ path: c.path, mode: '100644', type: 'blob', content: c.text })),
      },
    });
    const created = await this.request<{ sha: string }>(`/repos/${REPO}/git/commits`, {
      method: 'POST',
      body: { message, tree: newTree.sha, parents: [head] },
    });
    await this.request(`/repos/${REPO}/git/refs/heads/${BRANCH}`, {
      method: 'PATCH',
      body: { sha: created.sha, force: false },
    });
    return created.sha;
  }

  /** State of the GitHub Pages deploy for a commit ('unknown' if the token can't see Actions). */
  async deployState(commit: string): Promise<DeployState> {
    try {
      const { workflow_runs } = await this.request<{
        workflow_runs: { status: string; conclusion: string | null }[];
      }>(`/repos/${REPO}/actions/runs?head_sha=${commit}&per_page=1`);
      const run = workflow_runs[0];
      if (!run) return 'queued';
      if (run.status !== 'completed') return run.status === 'queued' ? 'queued' : 'building';
      return run.conclusion === 'success' ? 'live' : 'failed';
    } catch {
      return 'unknown';
    }
  }

  private async headCommit(): Promise<string> {
    const ref = await this.request<{ object: { sha: string } }>(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
    return ref.object.sha;
  }

  /** Path → blob SHA of the JSON files in the content folder at a commit. */
  private async contentBlobs(commit: string): Promise<Map<string, string>> {
    const { tree } = await this.request<{ tree: { path: string; type: string; sha: string }[] }>(
      `/repos/${REPO}/git/trees/${commit}?recursive=1`,
    );
    return new Map(
      tree
        .filter((e) => e.type === 'blob' && e.path.startsWith(`${CONTENT_DIR}/`) && e.path.endsWith('.json'))
        .map((e) => [e.path, e.sha]),
    );
  }

  private async request<T>(
    path: string,
    init: { method?: string; body?: unknown } = {},
    token = this.token(),
  ): Promise<T> {
    if (!token) throw new GitHubError('Not signed in.', 401);
    let res: Response;
    try {
      res = await fetch(API + path, {
        method: init.method ?? 'GET',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: init.body ? JSON.stringify(init.body) : undefined,
      });
    } catch {
      throw new GitHubError('Could not reach GitHub. Check your internet connection.');
    }
    if (!res.ok) throw new GitHubError(explain(res.status), res.status);
    return (await res.json()) as T;
  }
}

function explain(status: number): string {
  switch (status) {
    case 401:
      return 'GitHub rejected the token. It may be mistyped, expired or revoked. Create a new one.';
    case 403:
      return 'The token does not have permission for this. It needs "Contents: Read and write" on this repository.';
    case 404:
      return `GitHub could not find ${REPO}. Check that the token has access to this repository.`;
    case 409:
    case 422:
      return 'GitHub refused the change because the site was updated at the same time. Reload and try again.';
    default:
      return `GitHub returned an error (${status}). Try again in a minute.`;
  }
}

/** GitHub sends file contents as base64 (with line breaks); decode as UTF-8. */
export function decodeBase64(data: string): string {
  const binary = atob(data.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}
