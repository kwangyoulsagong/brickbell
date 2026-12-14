/**
 * @generated SignedSource<<5acbe9b31f710ec625dc2280faf7c0ac>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FirstThemeQuery$variables = Record<PropertyKey, never>;
export type FirstThemeQuery$data = {
  readonly themes: ReadonlyArray<{
    readonly slug: string;
  }>;
};
export type FirstThemeQuery = {
  response: FirstThemeQuery$data;
  variables: FirstThemeQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "slug",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "FirstThemeQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Theme",
        "kind": "LinkedField",
        "name": "themes",
        "plural": true,
        "selections": [
          (v0/*:: as any*/)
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
    "name": "FirstThemeQuery",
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
    "cacheID": "8520accfe45a9382acc88c0bc2243e4f",
    "id": null,
    "metadata": {},
    "name": "FirstThemeQuery",
    "operationKind": "query",
    "text": "query FirstThemeQuery {\n  themes {\n    slug\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "850f1ddd717ba3f22a64fcea23fa6843";

export default node;
