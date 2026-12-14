import { graphql } from 'relay-runtime';

export const themeListViewQuery = graphql`
  query ThemeListViewQuery($slug: String!, $sort: ThemeSetSort!) {
    themes {
      name
      slug
    }
    theme(slug: $slug) {
      name
      slug
      setCount
      firstYear
      lastYear
      ...ThemeSets_theme @arguments(sort: $sort)
    }
  }
`;
