import { LitElement, css, html, unsafeCSS, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { PokemonDetail } from './types/pokemon';
import { fetchPokemon } from './lib/pokeapi';
import { typeColor } from './lib/pokemon-colors';
import styles from './pokemon-detail.css?inline';

@customElement('pokemon-detail')
export class PokemonDetailEl extends LitElement {
  @property({ type: String }) idOrName: string | number = '';

  @state() private loading = true;
  @state() private error: string | null = null;
  @state() private data: PokemonDetail | null = null;

  private abort?: AbortController;

  connectedCallback(): void {
    super.connectedCallback();
    if (this.idOrName) this.load();
  }

  updated(changed: Map<string, unknown>): void {
    if (changed.has('idOrName')) this.load();
  }

  disconnectedCallback(): void {
    this.abort?.abort();
    super.disconnectedCallback();
  }

  private async load() {
    if (!this.idOrName) return;
    this.abort?.abort();
    this.abort = new AbortController();
    this.loading = true;
    this.error = null;
    this.data = null;
    try {
      const d = await fetchPokemon(this.idOrName, this.abort.signal);
      this.data = d;
      this.loading = false;
    } catch (e: any) {
      const msg = String(e?.message || '');
      const name = String((e && (e as any).name) || '');
      // Ignore expected aborts when a new request supersedes an old one
      if (name === 'AbortError' || msg.toLowerCase().includes('aborted')) return;
      this.error = msg || 'Failed to load Pokémon';
      this.loading = false;
    }
  }

  private onBackClick(e: Event) {
    e.preventDefault();
    if (history.length > 1) {
      history.back();
    } else {
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }

  render() {
    if (this.loading) return html`<div class="wrap"><a class="back" href="/" data-router-ignore @click=${this.onBackClick}>← Back</a><p>Loading…</p></div>`;
    if (this.error) return html`<div class="wrap"><a class="back" href="/" data-router-ignore @click=${this.onBackClick}>← Back</a><p class="error">${this.error}</p></div>`;
    const d = this.data!;
    return html`
      <div class="wrap">
        <a class="back" href="/" data-router-ignore @click=${this.onBackClick}>← Back</a>
        <div class="top">
          <div class="media">
            ${d.sprites.official || d.sprites.front_default
              ? html`<img src=${d.sprites.official ?? d.sprites.front_default!} alt=${d.name} />`
              : nothing}
          </div>
          <div>
            <h1 class="title">${d.name}</h1>
            <div class="subtitle">#${d.id}</div>
            <div class="badges">
              ${d.types.map(t => html`<span class="badge"><span class="dot" style=${`--c:${typeColor(t)}`}></span>${t}</span>`)}
            </div>

            <div class="panel grid">
              <div class="kv"><div class="k">Height</div><div>${(d.height/10).toFixed(1)} m</div></div>
              <div class="kv"><div class="k">Weight</div><div>${(d.weight/10).toFixed(1)} kg</div></div>
              <div class="kv" style="grid-column: 1 / -1"><div class="k">Abilities</div><div>${d.abilities.join(', ')}</div></div>
            </div>

            <div class="panel" style="margin-top:1rem;">
              <div class="stats">
                ${d.stats.map(s => html`<div class="stat"><div class="k">${s.name}</div><div class="bar"><div class="fill" style=${`width:${Math.min(s.value, 200)/2*1}%`}></div></div></div>`)}</div>
            </div>
          </div>
        </div>
      </div>`;
  }

  static styles = css`${unsafeCSS(styles)}`;
}

declare global { interface HTMLElementTagNameMap { 'pokemon-detail': PokemonDetailEl; } }
