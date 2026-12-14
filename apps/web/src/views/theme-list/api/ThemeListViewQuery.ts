import { graphql } from 'relay-runtime';

export const themeListViewQuery = graphql`
  query ThemeListViewQuery($slug: String!, $sort: ThemeSetSort!, $subTheme: Int) {
    theme(slug: $slug) {
      name
      slug
      setCount
      firstYear
      lastYear
      subThemes {
        code
        name
        setCount
      }
      ...ThemeSets_theme @arguments(sort: $sort, subTheme: $subTheme)
    }
  }
`;
