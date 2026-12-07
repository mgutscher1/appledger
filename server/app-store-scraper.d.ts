declare module 'app-store-scraper' {
  export interface AppStoreCleanApp {
    id: number;
    appId: string;
    title: string;
    url: string;
    description?: string;
    icon: string;
    genres?: string[];
    genreIds?: string[];
    primaryGenre?: string;
    primaryGenreId?: number;
    contentRating?: string;
    languages?: string[];
    size?: string;
    requiredOsVersion?: string;
    released?: string;
    updated?: string;
    releaseNotes?: string;
    version?: string;
    price?: number;
    currency?: string;
    free?: boolean;
    developerId?: number | string;
    developer: string;
    developerUrl?: string;
    developerWebsite?: string;
    score?: number;
    reviews?: number;
    currentVersionScore?: number;
    currentVersionReviews?: number;
    screenshots?: string[];
    ipadScreenshots?: string[];
    histogram?: Record<number, number>;
    ratings?: number;
    genre?: string;
  }

  export interface AppStoreReview {
    id: string;
    userName: string;
    userUrl?: string;
    version?: string;
    score: number;
    title: string;
    text: string;
    url?: string;
    updated?: string;
  }

  const store: {
    collection: {
      TOP_FREE_IOS: string;
      TOP_GROSSING_IOS: string;
      TOP_PAID_IOS: string;
      NEW_IOS: string;
      NEW_FREE_IOS: string;
    };
    sort: {
      RECENT: string;
      HELPFUL: string;
    };
    category: Record<string, number>;
    markets: Record<string, number>;
    search(opts: {
      term: string;
      num?: number;
      page?: number;
      country?: string;
      lang?: string;
      idsOnly?: boolean;
    }): Promise<AppStoreCleanApp[] | string[]>;
    app(opts: {
      id?: string | number;
      appId?: string;
      country?: string;
      lang?: string;
      ratings?: boolean;
    }): Promise<AppStoreCleanApp>;
    list(opts?: {
      collection?: string;
      category?: number;
      country?: string;
      lang?: string;
      num?: number;
      fullDetail?: boolean;
    }): Promise<AppStoreCleanApp[]>;
    reviews(opts: {
      id?: string | number;
      appId?: string;
      country?: string;
      page?: number;
      sort?: string;
    }): Promise<AppStoreReview[]>;
    ratings(opts: {
      id: string | number;
      country?: string;
    }): Promise<{ ratings: number; histogram: Record<number, number> }>;
    similar(opts: {
      id?: string | number;
      appId?: string;
      country?: string;
      lang?: string;
    }): Promise<AppStoreCleanApp[]>;
    suggest(opts: {
      term: string;
      country?: string;
    }): Promise<Array<{ term: string }>>;
    developer(opts: {
      devId: string | number;
      country?: string;
      lang?: string;
    }): Promise<AppStoreCleanApp[]>;
  };

  export default store;
}
