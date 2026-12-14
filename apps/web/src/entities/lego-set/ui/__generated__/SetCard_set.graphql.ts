/**
 * @generated SignedSource<<4288848c951d4ae37c1431a9467df8a7>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type SetCard_set$data = {
  readonly name: string;
  readonly partCount: number;
  readonly releasedYear: number;
  readonly setNumber: string;
  readonly " $fragmentType": "SetCard_set";
};
export type SetCard_set$key = {
  readonly " $data"?: SetCard_set$data;
  readonly " $fragmentSpreads": FragmentRefs<"SetCard_set">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "SetCard_set",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "setNumber",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "name",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "releasedYear",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "partCount",
      "storageKey": null
    }
  ],
  "type": "LegoSet",
  "abstractKey": null
};

(node as any).hash = "e089efedc9832290127660cd5438ceae";

export default node;
