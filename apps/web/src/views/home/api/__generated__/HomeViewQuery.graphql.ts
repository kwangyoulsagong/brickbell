/**
 * @generated SignedSource<<f6ce5ee8edcdfb484a6380046b87b1d1>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type HomeViewQuery$variables = Record<PropertyKey, never>;
export type HomeViewQuery$data = {
  readonly health: string;
};
export type HomeViewQuery = {
  response: HomeViewQuery$data;
  variables: HomeViewQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "health",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "HomeViewQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "HomeViewQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "0962a7ee551dc35a3b2d5d44da32e51b",
    "id": null,
    "metadata": {},
    "name": "HomeViewQuery",
    "operationKind": "query",
    "text": "query HomeViewQuery {\n  health\n}\n"
  }
};
})();

(node as any).hash = "df602ffd105970396f971e9cb94b9d8d";

export default node;
