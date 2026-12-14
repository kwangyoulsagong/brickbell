/**
 * @generated SignedSource<<5ebc354457ecd2db88a49788d91bf084>>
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
    readonly sourceName: string;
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
  "name": "sourceName",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "slug",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "group",
  "storageKey": null
},
v4 = {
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
          (v4/*:: as any*/),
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
          (v4/*:: as any*/),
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
    "cacheID": "e90434683adf1a0ab6d98f29a59e613b",
    "id": null,
    "metadata": {},
    "name": "CatalogViewQuery",
    "operationKind": "query",
    "text": "query CatalogViewQuery {\n  themes {\n    name\n    sourceName\n    slug\n    group\n    setCount\n    ...ThemeTile_theme\n    id\n  }\n}\n\nfragment ThemeTile_theme on Theme {\n  name\n  sourceName\n  slug\n  setCount\n  firstYear\n  lastYear\n}\n"
  }
};
})();

(node as any).hash = "ce7564b343db91872d002dc6aa544e23";

export default node;
