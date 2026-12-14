/**
 * @generated SignedSource<<c0e4f909b8a0246d27aa2aeedd953b4f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type ThemeGroup = "ADVENTURE" | "CHARACTERS" | "CITY" | "DISPLAY" | "KIDS" | "OTHER" | "SPACE" | "%future added value";
export type CatalogViewQuery$variables = Record<PropertyKey, never>;
export type CatalogViewQuery$data = {
  readonly themes: ReadonlyArray<{
    readonly group: ThemeGroup;
    readonly name: string;
    readonly setCount: number;
    readonly slug: string;
    readonly " $fragmentSpreads": FragmentRefs<"ThemeTile_theme">;
  }>;
};
export type CatalogViewQuery = {
  response: CatalogViewQuery$data;
  variables: CatalogViewQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "slug",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "group",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "setCount",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "CatalogViewQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Theme",
        "kind": "LinkedField",
        "name": "themes",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "ThemeTile_theme"
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "CatalogViewQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Theme",
        "kind": "LinkedField",
        "name": "themes",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "firstYear",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "lastYear",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "a3318e44ad079d8b4aacd95129ed39b5",
    "id": null,
    "metadata": {},
    "name": "CatalogViewQuery",
    "operationKind": "query",
    "text": "query CatalogViewQuery {\n  themes {\n    name\n    slug\n    group\n    setCount\n    ...ThemeTile_theme\n    id\n  }\n}\n\nfragment ThemeTile_theme on Theme {\n  name\n  slug\n  setCount\n  firstYear\n  lastYear\n}\n"
  }
};
})();

(node as any).hash = "94945d9a21b43dd52973bf3871edac05";

export default node;
