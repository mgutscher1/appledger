declare module 'google-play-scraper' {
  export interface GooglePlayAppSummary {
    appId: string;
    url: string;
    title: string;
    summary?: string;
    developer: string;
    developerId?: string;
    icon: string;
    score?: number;
    scoreText?: string;
    priceText?: string;
    price?: number;
    currency?: string;
    free?: boolean;
  }

  export interface GooglePlayFullApp extends GooglePlayAppSummary {
    description: string;
    descriptionHTML?: string;
    installs?: string;
    minInstalls?: number;
    maxInstalls?: number;
    ratings?: number;
    reviews?: number;
    histogram?: Record<1 | 2 | 3 | 4 | 5, number>;
    offersIAP?: boolean;
    IAPRange?: string;
    androidVersion?: string;
    androidVersionText?: string;
    developerEmail?: string;
    developerWebsite?: string;
    privacyPolicy?: string;
    genre?: string;
    genreId?: string;
    categories?: Array<{ name: string; id: string }>;
    headerImage?: string;
    screenshots?: string[];
    video?: string;
    contentRating?: string;
    adSupported?: boolean;
    released?: string;
    updated?: number;
    version?: string;
    recentChanges?: string;
    comments?: string[];
  }

  export interface GooglePlayReviewItem {
    id: string;
    userName: string;
    userImage?: string;
    date: string | null;
    score: number;
    scoreText: string;
    url: string;
    title: string | null;
    text: string;
    replyDate?: string | null;
    replyText?: string | null;
    version?: string | null;
    thumbsUp?: number;
  }

  export interface GooglePlayReviewsResponse {
    data: GooglePlayReviewItem[];
    nextPaginationToken: string | null;
  }

  const gplay: {
    collection: {
      TOP_FREE: string;
      TOP_PAID: string;
      GROSSING: string;
    };
    sort: {
      NEWEST: number;
      RATING: number;
      HELPFULNESS: number;
    };
    category: Record<string, string>;
    app(opts: {
      appId: string;
      lang?: string;
      country?: string;
    }): Promise<GooglePlayFullApp>;
    search(opts: {
      term: string;
      num?: number;
      lang?: string;
      country?: string;
      fullDetail?: boolean;
      price?: 'all' | 'free' | 'paid';
    }): Promise<GooglePlayAppSummary[]>;
    reviews(opts: {
      appId: string;
      sort?: number;
      num?: number;
      lang?: string;
      country?: string;
      paginate?: boolean;
      nextPaginationToken?: string | null;
    }): Promise<GooglePlayReviewsResponse>;
    similar(opts: {
      appId: string;
      lang?: string;
      country?: string;
      fullDetail?: boolean;
    }): Promise<GooglePlayAppSummary[]>;
    suggest(opts: {
      term: string;
      lang?: string;
      country?: string;
    }): Promise<string[]>;
    list(opts: {
      collection?: string;
      category?: string;
      num?: number;
      lang?: string;
      country?: string;
      fullDetail?: boolean;
    }): Promise<GooglePlayAppSummary[]>;
  };

  export default gplay;
}
