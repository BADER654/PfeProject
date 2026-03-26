export class TopContributorDto {
  userId: number;
  fullName: string;
  initials: string;
  department?: string;
  articlesCount: number;
  totalViews: number;
  totalLikes: number;
  score: number; // score composite 0–100
  rank: number;
}

export class TopContributorsResponseDto {
  period: { from: string; to: string };
  contributors: TopContributorDto[];
}