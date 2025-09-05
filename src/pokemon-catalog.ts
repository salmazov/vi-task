import { LitElement, css, html, nothing, unsafeCSS } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { PokemonItem, PokeType } from './types/pokemon';
import { typeColor } from './lib/pokemon-colors';
import { DEFAULT_CONCURRENCY, DEFAULT_LIMIT, fetchTypes, getPokemonItems } from './lib/pokeapi';
import componentCss from './pokemon-catalog.css?inline';

@customElement('pokemon-catalog')
export class PokemonCatalog extends LitElement {
  // Optional headline to show above the grid
  @property({ type: String }) headline: string | undefined;

  // Internal state
  @state() private loading = true;
  @state() private error: string | null = null;
  @state() private allTypes: PokeType[] = [];
  @state() private selectedTypes: Set<string> = new Set();
  @state() private items: PokemonItem[] = [];

  // Limit how many Pokémon to load
  @property({ type: Number, attribute: 'limit' }) limit = DEFAULT_LIMIT;
  // Network concurrency when fetching details
  @property({ type: Number, attribute: 'concurrency' }) concurrency = DEFAULT_CONCURRENCY;
  // Base for links to detail pages. Path-based by default.
  @property({ type: String, attribute: 'link-base' }) linkBase = '/pokemon/';

  private abort?: AbortController;

  connectedCallback(): void {
    super.connectedCallback();
    this.loadData();
  }

  disconnectedCallback(): void {
    this.abort?.abort();
    super.disconnectedCallback();
  }

  private async loadData() {
    this.loading = true;
    this.error = null;
    try {
      this.abort?.abort();
      this.abort = new AbortController();

      // Fetch types and items via API layer
      this.allTypes = await fetchTypes(this.abort.signal);
      this.items = await getPokemonItems(this.limit, {
        concurrency: this.concurrency,
        signal: this.abort.signal,
      });
      this.loading = false;
    } catch (err: any) {
      this.error = err?.message || 'Unknown error';
      this.loading = false;
    }
  }

  // Colors are provided by lib/pokemon-colors

  private onToggleType(type: string) {
    const set = new Set(this.selectedTypes);
    if (set.has(type)) set.delete(type);
    else set.add(type);
    this.selectedTypes = set;
  }

  private clearFilters() {
    this.selectedTypes = new Set();
  }

  private get filteredItems(): PokemonItem[] {
    if (!this.selectedTypes.size) return this.items;
    return this.items.filter((p) => p.types.some((t) => this.selectedTypes.has(t)));
  }

  private formatId(id: number): string {
    return `#${id}`;
  }

  render() {
    const headline = this.headline ?? 'These are our products';
    return html`
      <section class="wrap">
        <header class="headline" role="banner">
          <h1>${headline}</h1>
        </header>
        <div class="content">
          <aside class="filters" aria-label="Filters">
            <div class="filter-box">
              <div class="filter-head">Filter</div>
              <div class="filter-group">
                <div class="group-title">Type</div>
                ${this.allTypes.length
                  ? this.allTypes.map(
                      (t) => html`
                        <label class="type-row">
                          <input
                            type="checkbox"
                            .checked=${this.selectedTypes.has(t.name)}
                            @change=${() => this.onToggleType(t.name)}
                            aria-label=${`Filter by ${t.name}`}
                          />
                          <span class="dot" style=${`--c:${typeColor(t.name)}`}></span>
                          <span class="type-name">${t.name}</span>
                        </label>
                      `
                    )
                  : html`${this.loading ? html`<div>Loading…</div>` : nothing}`}
                ${this.selectedTypes.size
                  ? html`<button class="clear" @click=${this.clearFilters}>Clear</button>`
                  : nothing}
              </div>
            </div>
          </aside>
          <main class="grid" aria-busy=${this.loading ? 'true' : 'false'}>
            ${this.error
              ? html`<div class="error">${this.error}</div>`
              : this.filteredItems.map((p) => this.renderCard(p))}
            ${!this.error && !this.filteredItems.length && !this.loading
              ? html`<div class="empty">No results.</div>`
              : nothing}
          </main>
        </div>
      </section>`;
  }

  private renderCard(p: PokemonItem) {
    return html`<article class="card">
      <a class="hit" href=${`${this.linkBase}${p.id}`} aria-label=${p.name} title=${p.name}></a>
      <div class="id">${this.formatId(p.id)}</div>
      <div class="img-wrap" role="img" aria-label=${p.name}>
        ${p.image
          ? html`<img loading="lazy" src=${p.image} alt=${p.name} />`
          : html`<div class="img-fallback">${p.name}</div>`}
      </div>
      <div class="meta">
        <div class="name">${p.name}</div>
        <div class="types">
          ${p.types.map((t) => html`<span class="dot" title=${t} style=${`--c:${typeColor(t)}`}></span>`)}
        </div>
      </div>
    </article>`;
  }

  static styles = css`${unsafeCSS(componentCss)}`;
}

declare global {
  interface HTMLElementTagNameMap {
    'pokemon-catalog': PokemonCatalog;
  }
}
