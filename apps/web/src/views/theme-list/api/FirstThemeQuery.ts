import { graphql } from 'relay-runtime';

/** 카탈로그 첫 주소가 어느 테마로 갈지 정한다 */
export const firstThemeQuery = graphql`
  query FirstThemeQuery {
    themes {
      slug
    }
  }
`;
