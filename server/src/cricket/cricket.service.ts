
import {
  Injectable,
  ServiceUnavailableException,
  BadRequestException,
} from '@nestjs/common';

interface CacheEntry {
  expiresAt: number;
  value: unknown;
}

@Injectable()
export class CricketService {
  private readonly apiUrl = 'https://api.cricapi.com/v1';

  // In-memory cache to reduce API usage
  private readonly cache = new Map<string, CacheEntry>();

  private readonly CURRENT_MATCHES_TTL = 60 * 1000;
  private readonly MATCH_INFO_TTL = 60 * 1000;

  private async fetchFromApi(
    endpoint: string,
    params: Record<string, string>,
    cacheKey: string,
    ttl: number,
  ) {
    // Return cached response if still valid
    const cached = this.cache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const apiKey = process.env.CRICKETDATA_API_KEY;

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Cricket API key is not configured.',
      );
    }

    const url = new URL(`${this.apiUrl}/${endpoint}`);

    url.searchParams.set('apikey', apiKey);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    try {
      const response = await fetch(url.toString());

      if (!response.ok) {
        throw new Error(`Cricket API HTTP error: ${response.status}`);
      }

      const result = await response.json();

      if (result.status !== 'success') {
        throw new Error(
          result.reason || 'Cricket API returned an error.',
        );
      }

      const value = {
        info: result.info,
        data: result.data ?? [],
      };

      this.cache.set(cacheKey, {
        value,
        expiresAt: Date.now() + ttl,
      });

      return value;
    } catch (error) {
      console.error('Cricket API request failed:', error);

      throw new ServiceUnavailableException(
        'Unable to fetch cricket data. Please try again later.',
      );
    }
  }

  async getCurrentMatches() {
    const result = await this.fetchFromApi(
      'currentMatches',
      { offset: '0' },
      'currentMatches',
      this.CURRENT_MATCHES_TTL,
    );

    return {
      info: (result as any).info,
      matches: (result as any).data,
    };
  }

  async getMatchInfo(matchId: string) {
    if (!matchId || matchId.trim().length === 0) {
      throw new BadRequestException('Match ID is required.');
    }

    const result = await this.fetchFromApi(
      'match_info',
      { id: matchId },
      `matchInfo:${matchId}`,
      this.MATCH_INFO_TTL,
    );

    return {
      info: (result as any).info,
      match: (result as any).data,
    };
  }
}
