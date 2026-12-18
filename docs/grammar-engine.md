# Grammar engine

All outputs are constrained to the listed forms. src/engines/grammar.ts stores four case rows in the order Nominativ, Akkusativ, Dativ, Genitiv. Columns are masculine, feminine, neuter, plural. Noun rows contain singular, plural and genitive. The three groups of five determine gender. Keep those groups synchronized with the selectors if expanding the list. Dative plural adds n unless the curated plural ends in n or s. No indefinite plural article exists.

Use weak adjective endings after definite articles, mixed after ein and mein, and strong without an article. The grammar lab offers seven regular adjective stems. It does not infer endings for arbitrary stems or noun gender from free text.

The verb dataset contains six person forms for present and simple past, participle, auxiliary and optional separable prefix. Perfect constructions retain the auxiliary. The second subjunctive explorer provides selected present alternatives including würde constructions. The case finder asks about a specific construction. The word-order tool checks five curated strings and offers rearrangements by click, drag and arrow key. Unlisted patterns may be valid. Spatial diagrams distinguish a change of relation from activity within a location.

Extend each dataset with positive and negative examples in tests/unit/engines.test.ts. Compare the output with independently reviewed source pages before release. Free-form translations, sentence completions and reconstructions show models for self-assessment.
