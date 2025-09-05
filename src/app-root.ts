import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import './pokemon-catalog';
import './pokemon-detail';

type Route =
  | { name: 'home' }
  | { name: 'pokemon'; id: string };

function parsePath(): Route {
  const p = location.pathname || '/';
  const m = p.match(/^\/pokemon\/([^/]+)\/?$/);
  if (m) return { name: 'pokemon', id: decodeURIComponent(m[1]) };
  return { name: 'home' };
}

@customElement('app-root')
export class AppRoot extends LitElement {
  @state() private route: Route = parsePath();

  connectedCallback(): void {
    super.connectedCallback();
    this.onPopState = this.onPopState.bind(this);
    this.onGlobalClickCapture = this.onGlobalClickCapture.bind(this);
    window.addEventListener('popstate', this.onPopState);
    // Intercept anchor clicks for client-side navigation
    window.addEventListener('click', this.onGlobalClickCapture, true);
  }

  disconnectedCallback(): void {
    window.removeEventListener('popstate', this.onPopState);
    window.removeEventListener('click', this.onGlobalClickCapture, true);
    super.disconnectedCallback();
  }

  private onPopState() {
    this.route = parsePath();
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  private onGlobalClickCapture(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // Find the first anchor in the composed path
    const path = (e.composedPath?.() || []) as Array<EventTarget & { tagName?: string; href?: string }>;
    const anchor = path.find((n) => (n as any).tagName === 'A') as HTMLAnchorElement | undefined;
    if (!anchor) return;
    // Allow components to opt out, e.g. for custom back handling
    if (anchor.hasAttribute('data-router-ignore') || anchor.getAttribute('rel') === 'external' || anchor.getAttribute('target') === '_blank') return;
    const href = anchor.getAttribute('href');
    if (!href || !href.startsWith('/')) return;
    const url = new URL(href, location.origin);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    history.pushState({}, '', url.pathname);
    this.onPopState();
  }

  render() {
    if (this.route.name === 'pokemon') {
      return html`<pokemon-detail .idOrName=${this.route.id}></pokemon-detail>`;
    }
    return html`<pokemon-catalog headline="These are our products" limit="151" link-base="/pokemon/"></pokemon-catalog>`;
  }

  static styles = css`:host{display:block}`;
}

declare global { interface HTMLElementTagNameMap { 'app-root': AppRoot } }
