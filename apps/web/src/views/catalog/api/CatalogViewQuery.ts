import { graphql } from 'relay-runtime';

export const catalogViewQuery = graphql`
  query CatalogViewQuery {
    themes {
      name
      sourceName
      slug
      group
      setCount
      ...ThemeTile_theme
    }
  }
`;
