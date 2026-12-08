import { useEffect, useState } from "react";
import "./App.css";

const TOTAL = 10;
const TYPES = {
  grass: "Planta",
  poison: "Veneno",
  fire: "Fuego",
  flying: "Volador",
  water: "Agua",
  bug: "Bicho",
};
const number = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 1 });

function apiBase() {
  const value = import.meta.env.VITE_POKEAPI_BASE_URL?.trim();
  if (!value)
    throw new Error(
      "Falta configurar la URL de la PokéAPI. Revisa .env y vuelve a compilar.",
    );
  const url = new URL(value);
  if (!["https:", "http:"].includes(url.protocol) || url.search || url.hash)
    throw new Error("La URL configurada para la PokéAPI no es válida.");
  return `${url.href.replace(/\/+$/, "")}/`;
}

async function getJson(base, path, signal) {
  const response = await fetch(new URL(path, base), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw new Error(
      `La PokéAPI respondió con el código ${response.status}. Inténtalo de nuevo.`,
    );
  return response.json();
}

async function getCollection(signal) {
  const base = apiBase();
  const list = await getJson(base, "pokemon?limit=10&offset=0", signal);
  if (!Array.isArray(list.results) || list.results.length < TOTAL)
    throw new Error("La API no devolvió los 10 Pokémon necesarios.");
  return Promise.all(
    list.results.slice(0, TOTAL).map(async (entry) => {
      const pokemon = await getJson(
        base,
        `pokemon/${encodeURIComponent(entry.name)}/`,
        signal,
      );
      const species = await getJson(
        base,
        `pokemon-species/${pokemon.id}/`,
        signal,
      );
      const text =
        species.flavor_text_entries?.find(
          (item) => item.language.name === "es",
        ) ??
        species.flavor_text_entries?.find(
          (item) => item.language.name === "en",
        );
      const image =
        pokemon.sprites?.other?.["official-artwork"]?.front_default ??
        pokemon.sprites?.front_default;
      if (!text?.flavor_text || !image || !pokemon.name)
        throw new Error(
          "Un Pokémon no tiene todos los datos necesarios. Inténtalo de nuevo.",
        );
      return {
        id: pokemon.id,
        name: pokemon.name,
        image,
        fallbackImage: pokemon.sprites.front_default,
        description: text.flavor_text
          .replace(/[\n\r\f]+/g, " ")
          .replace(/\s+/g, " ")
          .trim(),
        language: text.language.name,
        types: pokemon.types.map((item) => item.type.name),
        height: pokemon.height / 10,
        weight: pokemon.weight / 10,
      };
    }),
  );
}

function Pokeball({ className = "" }) {
  return (
    <span className={`pokeball ${className}`} aria-hidden="true">
      <span />
    </span>
  );
}

function PokemonCard({ pokemon, index }) {
  return (
    <article
      className={`pokemon-card type-${pokemon.types[0]}`}
      data-testid="pokemon-card"
      style={{ "--order": index }}
      aria-labelledby={`name-${pokemon.id}`}
    >
      <div className="card-topline">
        <span>POKÉMON</span>
        <span>#{String(pokemon.id).padStart(3, "0")}</span>
      </div>
      <div className="artwork">
        <span className="artwork-ring" aria-hidden="true" />
        <img
          src={pokemon.image}
          alt={pokemon.name}
          width="200"
          height="200"
          decoding="async"
          onError={(event) => {
            if (
              pokemon.fallbackImage &&
              event.currentTarget.src !== pokemon.fallbackImage
            )
              event.currentTarget.src = pokemon.fallbackImage;
          }}
        />
      </div>
      <div className="card-content">
        <h3 id={`name-${pokemon.id}`}>{pokemon.name}</h3>
        <div className="type-list">
          {pokemon.types.map((type) => (
            <span key={type} className={`type-badge badge-${type}`}>
              {TYPES[type] ?? type}
            </span>
          ))}
        </div>
        <p className="description" lang={pokemon.language}>
          {pokemon.description}
        </p>
        <div className="card-facts">
          <span>
            <small>ALTURA</small>
            {number.format(pokemon.height)} m
          </span>
          <span>
            <small>PESO</small>
            {number.format(pokemon.weight)} kg
          </span>
        </div>
      </div>
    </article>
  );
}

export default function App() {
  const [collection, setCollection] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setCollection([]);
    getCollection(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setCollection(items);
      })
      .catch((reason) => {
        if (!controller.signal.aborted)
          setError(
            reason.name === "TimeoutError"
              ? "La PokéAPI tardó demasiado en responder. Comprueba tu conexión e inténtalo de nuevo."
              : reason.message === "Failed to fetch"
                ? "No se pudo conectar con la PokéAPI. Comprueba tu conexión e inténtalo de nuevo."
                : reason.message,
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="PokéAtlas, inicio">
          <Pokeball />
          <span>
            poké<span className="brand-light">atlas</span>
            <span className="brand-period">.</span>
          </span>
        </a>
        <span className="edition">
          EL ARCHIVO DE KANTO <span>VOL. 01</span>
        </span>
        <a className="nav-link" href="#coleccion">
          Explorar colección <span aria-hidden="true">↗</span>
        </a>
      </header>
      <main id="inicio">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span /> PRIMERA GENERACIÓN · PRIMEROS DESCUBRIMIENTOS
            </p>
            <h1 id="hero-title">
              Toda aventura
              <br />
              tiene un <span>inicio.</span>
            </h1>
            <p className="hero-description">
              Diez Pokémon, diez historias. Descubre a los primeros compañeros
              de una aventura que nunca pasa de moda.
            </p>
            <a className="primary-link" href="#coleccion">
              Conoce a los diez <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="hero-graphic" aria-hidden="true">
            <span className="graphic-note">REGISTRO DE CAMPO</span>
            <span className="orbit orbit-one" />
            <span className="orbit orbit-two" />
            <Pokeball className="hero-ball" />
            <span className="graphic-tag">
              KANTO
              <br />
              <b>001—010</b>
            </span>
            <span className="graphic-cross">+</span>
          </div>
        </section>
        <section
          id="coleccion"
          className="collection"
          aria-labelledby="collection-title"
          aria-busy={loading}
        >
          <div className="collection-heading">
            <div>
              <p className="eyebrow">PEQUEÑOS COMIENZOS. GRANDES COMPAÑEROS.</p>
              <h2 id="collection-title">
                La primera colección<span>.</span>
              </h2>
            </div>
            <div className="collection-status" role="status" aria-live="polite">
              <span className={error ? "status-dot error-dot" : "status-dot"} />
              {loading
                ? "Consultando la PokéAPI…"
                : error
                  ? "Conexión pendiente"
                  : `${collection.length} de 10 · Colección completa`}
            </div>
          </div>
          {error ? (
            <div className="error-panel" role="alert">
              <Pokeball />
              <h3>Una pequeña pausa en la aventura.</h3>
              <p>{error}</p>
              <button onClick={() => setAttempt((value) => value + 1)}>
                Volver a intentar <span aria-hidden="true">↻</span>
              </button>
            </div>
          ) : loading ? (
            <div
              className="pokemon-grid skeleton-grid"
              aria-label="Cargando los diez Pokémon"
            >
              {Array.from({ length: TOTAL }, (_, index) => (
                <div className="skeleton-card" key={index}>
                  <div />
                  <span />
                  <span />
                </div>
              ))}
            </div>
          ) : (
            <div className="pokemon-grid">
              {collection.map((pokemon, index) => (
                <PokemonCard key={pokemon.id} pokemon={pokemon} index={index} />
              ))}
            </div>
          )}
          <div className="collection-bottom">
            <span>01 — 10 / EL COMIENZO DE TODO</span>
            <button
              className="reload-button"
              onClick={() => setAttempt((value) => value + 1)}
              disabled={loading}
            >
              Actualizar colección <span aria-hidden="true">↻</span>
            </button>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <a className="brand footer-brand" href="#inicio">
          <Pokeball />
          <span>
            poké<span className="brand-light">atlas</span>.
          </span>
        </a>
        <p>Una pequeña colección para una gran aventura.</p>
        <div>
          <span>
            Datos e imágenes:{" "}
            <a href="https://pokeapi.co/" target="_blank" rel="noreferrer">
              PokéAPI ↗
            </a>
          </span>
          <span>Pablo Ortega · TAS7</span>
        </div>
      </footer>
    </div>
  );
}
