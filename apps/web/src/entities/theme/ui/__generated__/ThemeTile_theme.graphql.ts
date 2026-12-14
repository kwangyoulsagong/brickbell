/**
 * @generated SignedSource<<12a2f7ed60213cdff294d337cdf186bf>>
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
  readonly sourceName: string;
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
      "name": "sourceName",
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

(node as any).hash = "3bdd6032923d98de8c7a5da7a3d32702";

export default node;
