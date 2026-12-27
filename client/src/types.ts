
export interface User {
  id: string;
  name: string;
  email: string;
}

export interface InningsScore {
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
}

export interface Scoreboard {
  matchId: string;
  team: string;
  opponent: string;
  innings: number;
  status: string;
  winner?: string | null;
  result?: string | null;
  runs: number;
  wickets: number;
  overs: string;
  legalBalls: number;
  runRate: number;
  firstInnings?: InningsScore;
  secondInnings?: InningsScore;
  target?: number;
  requiredRuns?: number;
}

export interface Ball {
  id: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  batsman: string;
  bowler: string;
  totalRuns: number;
  isWicket: boolean;
  isLegal: boolean;
  commentary?: string | null;
}

export interface ChatMessage {
  id: string;
  text: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  points: number;
  rank: number;
}

export type Bucket =
  | 'ZERO_TO_FIVE'
  | 'SIX_TO_TEN'
  | 'ELEVEN_PLUS';

export interface CricketTeamInfo {
  name: string;
  shortname: string;
  img: string;
}

export interface CricketInningsScore {
  r: number;
  w: number;
  o: number;
  inning: string;
}


export interface CricketPlayer {
  id: string;
  name: string;
  cricbuzz_id?: string;
}

export interface CricketBattingEntry {
  batsman: CricketPlayer;
  dismissal?: string;
  bowler?: CricketPlayer;
  catcher?: CricketPlayer;
  'dismissal-text'?: string;
  r: number;
  b: number;
  '4s': number;
  '6s': number;
  sr: number;
}

export interface CricketBowlingEntry {
  bowler: CricketPlayer;
  o: number;
  m: number;
  r: number;
  w: number;
  nb: number;
  wd: number;
  eco: number;
}

export interface CricketScorecardInnings {
  batting: CricketBattingEntry[];
  bowling: CricketBowlingEntry[];
  inning: string;
}


export interface CricketPlayer {
  id: string;
  name: string;
  cricbuzz_id?: string;
}

export interface CricketBattingEntry {
  batsman: CricketPlayer;
  dismissal?: string;
  bowler?: CricketPlayer;
  catcher?: CricketPlayer;
  'dismissal-text'?: string;
  r: number;
  b: number;
  '4s': number;
  '6s': number;
  sr: number;
}

export interface CricketBowlingEntry {
  bowler: CricketPlayer;
  o: number;
  m: number;
  r: number;
  w: number;
  nb: number;
  wd: number;
  eco: number;
}

export interface CricketScorecardInnings {
  batting: CricketBattingEntry[];
  bowling: CricketBowlingEntry[];
  inning: string;
}

export interface CricketMatch {
  id: string;
  name: string;
  matchType: string;
  status: string;
  venue: string;
  date: string;
  dateTimeGMT: string;
  teams: string[];
  teamInfo: CricketTeamInfo[];
  score: CricketInningsScore[];
  scorecard?: CricketScorecardInnings[];
  tossWinner?: string;
  tossChoice?: string;
  series_id?: string;
  fantasyEnabled: boolean;
  bbbEnabled: boolean;
  hasSquad: boolean;
  matchStarted: boolean;
  matchEnded: boolean;
}



export interface CricketMatchInfoResponse {
  info: {
    hitsToday: number;
    hitsUsed: number;
    hitsLimit: number;
  };
  match: CricketMatch;
}

export interface CricketMatchesResponse {
  info: {
    hitsToday: number;
    hitsUsed: number;
    hitsLimit: number;
    totalRows: number;
  };
  matches: CricketMatch[];
}
