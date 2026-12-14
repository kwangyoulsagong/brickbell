/**
 * @generated SignedSource<<1b4511b84105fba8e62650b37ed274f0>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type SetCard_set$data = {
  readonly imageUrl: string | null | undefined;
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
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "imageUrl",
      "storageKey": null
    }
  ],
  "type": "LegoSet",
  "abstractKey": null
};

(node as any).hash = "2248989159bb8a87d3c2e01efe3854ef";

export default node;
