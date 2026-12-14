import { graphql } from 'relay-runtime';

export const themeListViewQuery = graphql`
  query ThemeListViewQuery($slug: String!, $sort: ThemeSetSort!, $subTheme: Int) {
    theme(slug: $slug) {
      name
      sourceName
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
