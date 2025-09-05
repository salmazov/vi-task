export type PokemonItem = {
  id: number;
  name: string;
  image: string | null;
  types: string[];
};

export type PokeType = {
  name: string;
};

export type PokemonStat = {
  name: string;
  value: number;
};

export type PokemonDetail = PokemonItem & {
  height: number; // decimetres
  weight: number; // hectograms
  abilities: string[];
  stats: PokemonStat[]; // base stats
  sprites: {
    front_default?: string | null;
    official?: string | null;
  };
};
