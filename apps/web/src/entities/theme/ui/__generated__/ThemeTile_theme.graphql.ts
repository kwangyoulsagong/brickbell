/**
 * @generated SignedSource<<63239b62260ba27cb0d8b5d8ddc1fd7e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type ThemeTile_theme$data = {
  readonly firstYear: number | null | undefined;
  readonly lastYear: number | null | undefined;
  readonly name: string;
  readonly setCount: number;
  readonly slug: string;
  readonly " $fragmentType": "ThemeTile_theme";
};
export type ThemeTile_theme$key = {
  readonly " $data"?: ThemeTile_theme$data;
  readonly " $fragmentSpreads": FragmentRefs<"ThemeTile_theme">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "ThemeTile_theme",
  "selections": [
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
      "name": "slug",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "setCount",
      "storageKey": null
    },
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
    }
  ],
  "type": "Theme",
  "abstractKey": null
};

(node as any).hash = "cf638ab1cb1cdb7d7910c339fd46d384";

export default node;
