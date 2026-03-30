import { create } from "zustand";

interface SearchStore {
  recentSearches: { gameName: string; tagLine: string; platform: string }[];
  addSearch: (gameName: string, tagLine: string, platform: string) => void;
  clearSearches: () => void;
}

export const useSearchStore = create<SearchStore>((set) => ({
  recentSearches: [],
  addSearch: (gameName, tagLine, platform) =>
    set((state) => {
      const key = `${platform}:${gameName}#${tagLine}`;
      const filtered = state.recentSearches.filter(
        (s) => `${s.platform}:${s.gameName}#${s.tagLine}` !== key
      );
      return {
        recentSearches: [
          { gameName, tagLine, platform },
          ...filtered,
        ].slice(0, 10),
      };
    }),
  clearSearches: () => set({ recentSearches: [] }),
}));
