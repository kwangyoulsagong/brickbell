import { graphql } from 'relay-runtime';

export const homeViewQuery = graphql`
  query HomeViewQuery {
    health
  }
`;
