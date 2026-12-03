export const HTML_CSS_PAGES = [
  [
    {
      "title": "Plan your page before coding",
      "teach": "Lesson 1 taught the basic tags. Now decide what information your visitor needs before choosing HTML. A page should have a clear title, one main content area and meaningful sections. Use heading levels in order: h1 for the topic, h2 for each section, h3 for a subsection. Do not choose a heading because of its size; CSS handles size. A wireframe is a sketch of the layout, not actual code.",
      "example": {
        "html": "<header><h1>Reef Café</h1></header>\n<main><section><h2>Menu</h2><h3>Drinks</h3><p>Water</p></section></main>\n<footer>Open daily</footer>",
        "css": "",
        "js": ""
      },
      "task": "Create a main section with h1 Reef Library, h2 Books and h3 Fiction.",
      "starter": {
        "html": "<main></main>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "main h1",
          "kind": "text",
          "value": "Reef Library"
        },
        {
          "selector": "main h2",
          "kind": "text",
          "value": "Books"
        },
        {
          "selector": "main h3",
          "kind": "text",
          "value": "Fiction"
        }
      ],
      "questions": [
        [
          "Which heading is the main topic?",
          [
            "h1",
            "h6",
            "p",
            "title"
          ],
          0
        ],
        [
          "What should choose a heading level?",
          [
            "Content hierarchy",
            "Font size",
            "Color",
            "Screen width"
          ],
          0
        ],
        [
          "What does a wireframe show?",
          [
            "A rough page layout",
            "A database password",
            "A compiled program",
            "CSS specificity"
          ],
          0
        ],
        [
          "Which belongs in main?",
          [
            "Primary page content",
            "Only metadata",
            "All repeated site links",
            "The doctype"
          ],
          0
        ]
      ]
    },
    {
      "title": "Paths and multi-page sites",
      "teach": "A relative path is interpreted from the current document. If index.html and about.html are siblings, href=\"about.html\" works. If about.html is in pages, use pages/about.html from index. From pages/about.html, ../index.html goes up one folder. Absolute URLs start with a scheme such as https://. A fragment #contact points to an element whose id is contact. Use descriptive link text. In the sandbox links may not open other pages; test local paths in your browser.",
      "example": {
        "html": "<nav><a href=\"about.html\">About us</a> <a href=\"pages/contact.html\">Contact</a></nav>\n<a href=\"#hours\">See hours</a><p id=\"hours\">Open 9–5</p>",
        "css": "",
        "js": ""
      },
      "task": "Create a nav link to ../index.html called Home and a link to #details with a corresponding id.",
      "starter": {
        "html": "<nav></nav>\n<p>Details</p>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "nav a",
          "kind": "attr",
          "value": "../index.html",
          "property": "href"
        },
        {
          "selector": "a[href=\"#details\"]",
          "kind": "exists",
          "value": true
        },
        {
          "selector": "#details",
          "kind": "exists",
          "value": true
        }
      ],
      "questions": [
        [
          "What does ../ mean in a path?",
          [
            "Go up one folder",
            "Go to the web root always",
            "Create a file",
            "Open the console"
          ],
          0
        ],
        [
          "What matches #details?",
          [
            "id=\"details\"",
            "class=\"details\" only",
            "type=\"details\"",
            "name of a CSS file"
          ],
          0
        ],
        [
          "If pages and index.html are siblings, how do you reach pages/help.html?",
          [
            "pages/help.html",
            "../pages/help.html",
            "help.html",
            "index.html/help.html"
          ],
          0
        ],
        [
          "Which link text is most descriptive?",
          [
            "Read the help guide",
            "Click here",
            "Here",
            "Link"
          ],
          0
        ]
      ]
    },
    {
      "title": "Accessible images and media",
      "teach": "An image needs useful alt text when it conveys information; a purely decorative image may use alt=\"\". A figure groups an image with a figcaption. width and height attributes reserve space and can reduce layout shifts. Audio and video use controls for user interaction, and captions or transcripts make content accessible. This sandbox permits only embedded data media; use actual local files for larger media.",
      "example": {
        "html": "<figure><img alt=\"Purple rectangle\" width=\"80\" height=\"40\" src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40'%3E%3Crect width='80' height='40' fill='purple'/%3E%3C/svg%3E\"><figcaption>Sample illustration</figcaption></figure>",
        "css": "",
        "js": ""
      },
      "task": "Wrap the provided image in figure and add figcaption Sample art; give the image alt Blue square.",
      "starter": {
        "html": "<img src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40' fill='blue'/%3E%3C/svg%3E\">",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "figure img",
          "kind": "attr",
          "value": "Blue square",
          "property": "alt"
        },
        {
          "selector": "figure figcaption",
          "kind": "text",
          "value": "Sample art"
        }
      ],
      "questions": [
        [
          "What is figcaption for?",
          [
            "A figure caption",
            "An image path",
            "A JavaScript event",
            "A navigation link"
          ],
          0
        ],
        [
          "What alt is appropriate for a purely decorative image?",
          [
            "An empty alt attribute",
            "The filename always",
            "A random word",
            "A long URL"
          ],
          0
        ],
        [
          "Which attribute exposes built-in audio playback controls?",
          [
            "controls",
            "alt",
            "href",
            "class"
          ],
          0
        ],
        [
          "Why specify image dimensions?",
          [
            "Reserve layout space",
            "Encrypt the image",
            "Change alt text",
            "Force a download"
          ],
          0
        ]
      ]
    },
    {
      "title": "Forms with validation",
      "teach": "Use form, label and input together. name identifies a submitted field, while id identifies a DOM element. required requires a value; min/max constrain numbers; minlength constrains text. placeholder is only a hint, not a label. A fieldset groups related controls and legend names the group. Browser validation is useful but not a substitute for server validation. The playground blocks actual form submissions.",
      "example": {
        "html": "<form><fieldset><legend>Registration</legend><label for=\"email\">Email</label><input id=\"email\" name=\"email\" type=\"email\" required><label for=\"age\">Age</label><input id=\"age\" name=\"age\" type=\"number\" min=\"1\" max=\"120\" required><button type=\"submit\">Submit</button></fieldset></form>",
        "css": "",
        "js": ""
      },
      "task": "Create a labeled required email field and a number field #quantity with min 1 and max 10.",
      "starter": {
        "html": "<form></form>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "label[for=\"email\"]",
          "kind": "exists",
          "value": true
        },
        {
          "selector": "#email",
          "kind": "attr",
          "value": "email",
          "property": "type"
        },
        {
          "selector": "#email[required]",
          "kind": "exists",
          "value": true
        },
        {
          "selector": "#quantity",
          "kind": "attr",
          "value": "1",
          "property": "min"
        },
        {
          "selector": "#quantity",
          "kind": "attr",
          "value": "10",
          "property": "max"
        }
      ],
      "questions": [
        [
          "What does required do?",
          [
            "Requires a value before valid submission",
            "Makes text red",
            "Creates a label",
            "Hides an input"
          ],
          0
        ],
        [
          "Which attribute identifies a submitted field?",
          [
            "name",
            "style",
            "class",
            "alt"
          ],
          0
        ],
        [
          "What labels a fieldset?",
          [
            "legend",
            "caption",
            "title only",
            "h6"
          ],
          0
        ],
        [
          "Which type validates an email-shaped value?",
          [
            "email",
            "number",
            "checkbox",
            "range"
          ],
          0
        ]
      ]
    },
    {
      "title": "Tables, lists and disclosure",
      "teach": "Use tables for related data, with thead and tbody to group rows. th scope=\"col\" identifies column headers. Use dl, dt and dd for term–description pairs. details with summary provides a disclosure widget that users can expand without JavaScript. These elements carry semantics that plain div elements do not.",
      "example": {
        "html": "<table><caption>Opening hours</caption><thead><tr><th scope=\"col\">Day</th><th scope=\"col\">Hours</th></tr></thead><tbody><tr><td>Monday</td><td>9–5</td></tr></tbody></table>\n<dl><dt>HTML</dt><dd>Page structure</dd></dl>\n<details><summary>More information</summary><p>Welcome!</p></details>",
        "css": "",
        "js": ""
      },
      "task": "Make a details element with summary FAQ and paragraph Welcome. Make a dl with term CSS and description Styling.",
      "starter": {
        "html": "<details></details>\n<dl></dl>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "details summary",
          "kind": "text",
          "value": "FAQ"
        },
        {
          "selector": "details p",
          "kind": "text",
          "value": "Welcome"
        },
        {
          "selector": "dl dt",
          "kind": "text",
          "value": "CSS"
        },
        {
          "selector": "dl dd",
          "kind": "text",
          "value": "Styling"
        }
      ],
      "questions": [
        [
          "Which opens a disclosure widget?",
          [
            "summary inside details",
            "img",
            "td",
            "meta"
          ],
          0
        ],
        [
          "Which tag represents a description term?",
          [
            "dt",
            "dd",
            "li",
            "tr"
          ],
          0
        ],
        [
          "Which groups table data rows?",
          [
            "tbody",
            "head",
            "footer",
            "nav"
          ],
          0
        ],
        [
          "What identifies a column header?",
          [
            "th scope=\"col\"",
            "td id=\"col\"",
            "tr class=\"col\"",
            "p scope=\"col\""
          ],
          0
        ]
      ]
    },
    {
      "title": "Build an accessible profile page",
      "teach": "Combine semantic layout, meaningful text, links, form labels and accessible images. Check the page by pressing Tab: buttons and links should receive focus in sensible order. Use a single main and meaningful headings. Avoid positive tabindex values or clickable divs where a native button works. HTML validation helps catch invalid nesting and missing tags.",
      "example": {
        "html": "<header><h1>Student profile</h1></header>\n<main><section><h2>About</h2><p>I am learning.</p></section><form><label for=\"nickname\">Nickname</label><input id=\"nickname\" name=\"nickname\"><button type=\"button\">Save</button></form></main>\n<footer>Student project</footer>",
        "css": "",
        "js": ""
      },
      "task": "Create your own profile with header h1 My profile, main section h2 About, a labeled input #nickname, and footer.",
      "starter": {
        "html": "<header></header><main></main><footer></footer>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "header h1",
          "kind": "text",
          "value": "My profile"
        },
        {
          "selector": "main section h2",
          "kind": "text",
          "value": "About"
        },
        {
          "selector": "label[for=\"nickname\"]",
          "kind": "exists",
          "value": true
        },
        {
          "selector": "#nickname",
          "kind": "exists",
          "value": true
        },
        {
          "selector": "footer",
          "kind": "exists",
          "value": true
        }
      ],
      "questions": [
        [
          "What is a better interactive control than a clickable div?",
          [
            "Native button",
            "A span with no role",
            "A picture only",
            "A paragraph"
          ],
          0
        ],
        [
          "What does pressing Tab test?",
          [
            "Keyboard focus order",
            "File size",
            "Network speed",
            "CSS download time"
          ],
          0
        ],
        [
          "Which is a useful accessibility improvement?",
          [
            "Labels for form controls",
            "Removing all labels",
            "Using color alone",
            "Using only div tags"
          ],
          0
        ],
        [
          "Why check nesting?",
          [
            "Browsers may repair invalid structure unpredictably",
            "It changes the operating system",
            "It installs Node.js",
            "It removes CSS"
          ],
          0
        ]
      ]
    }
  ],
  [
    {
      "title": "How the cascade works",
      "teach": "CSS combines rules from different sources. For normal author rules, selector specificity determines which conflicting property wins, then source order breaks ties. IDs outrank classes, which outrank element names. Inheritance passes some properties (color, font-family) from parent to child; padding and borders are not normally inherited. Use classes for reusable components and keep selectors simple.",
      "example": {
        "html": "<main><p class=\"note\" id=\"special\">Example</p><p class=\"note\">Other</p></main>",
        "css": "main { color: green; }\np { color: red; }\n.note { color: blue; }\n#special { color: purple; }",
        "js": ""
      },
      "task": "Make all p blue using a class but make #special red. Give main font-family monospace.",
      "starter": {
        "html": "<main><p class=\"note\" id=\"special\">First</p><p class=\"note\">Second</p></main>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": "#special",
          "kind": "style",
          "value": "rgb(255, 0, 0)",
          "property": "color"
        },
        {
          "selector": "p.note:nth-child(2)",
          "kind": "style",
          "value": "rgb(0, 0, 255)",
          "property": "color"
        },
        {
          "selector": "main",
          "kind": "style",
          "value": "monospace",
          "property": "fontFamily"
        }
      ],
      "questions": [
        [
          "Which is more specific?",
          [
            "#special",
            ".note",
            "p",
            "*"
          ],
          0
        ],
        [
          "What breaks a tie in equal specificity?",
          [
            "Later source order",
            "File size",
            "Screen width",
            "Alphabetical order"
          ],
          0
        ],
        [
          "Which normally inherits?",
          [
            "color",
            "margin",
            "border",
            "width"
          ],
          0
        ],
        [
          "Which is useful for reusable components?",
          [
            "Classes",
            "Unique IDs on every rule",
            "Only inline styles",
            "Only !important"
          ],
          0
        ]
      ]
    },
    {
      "title": "Units, colors and custom properties",
      "teach": "px is a CSS pixel; rem is relative to the root font size; em depends on font size; % often depends on the containing element. Colors can use keywords, hex (#ff0000), rgb or hsl. A custom property starts with -- and is read with var(--name). Define shared values in :root to keep a theme consistent. Use contrast so text remains readable.",
      "example": {
        "html": "<div class=\"card\">Theme</div>",
        "css": ":root { --accent: #663399; }\n.card { background: var(--accent); color: white; padding: 1rem; width: 75%; }",
        "js": ""
      },
      "task": "Define --accent as blue and apply it to .card background. Set card padding to 16px.",
      "starter": {
        "html": "<div class=\"card\">Theme</div>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": ".card",
          "kind": "style",
          "value": "rgb(0, 0, 255)",
          "property": "backgroundColor"
        },
        {
          "selector": ".card",
          "kind": "style",
          "value": "16px",
          "property": "paddingTop"
        }
      ],
      "questions": [
        [
          "What is rem relative to?",
          [
            "Root font size",
            "Viewport height",
            "Image width",
            "Number of elements"
          ],
          0
        ],
        [
          "How do you read --accent?",
          [
            "var(--accent)",
            "get(accent)",
            "css.accent",
            "$accent"
          ],
          0
        ],
        [
          "What hex color is #ff0000?",
          [
            "Red",
            "Blue",
            "White",
            "Green"
          ],
          0
        ],
        [
          "Why use custom properties?",
          [
            "Reuse shared theme values",
            "Run JavaScript",
            "Create HTML tags",
            "Remove accessibility"
          ],
          0
        ]
      ]
    },
    {
      "title": "Sizing and normal flow",
      "teach": "Block elements normally occupy available width; inline elements flow with text. inline-block accepts width and height while staying inline. box-sizing: border-box includes padding and border inside declared width. max-width caps size; overflow controls what happens to content that exceeds a box. Use flexible width and avoid fixed widths on small screens.",
      "example": {
        "html": "<div class=\"panel\">Content</div>",
        "css": " .panel { width: 100%; max-width: 320px; box-sizing: border-box; padding: 20px; border: 2px solid teal; overflow: auto; }",
        "js": ""
      },
      "task": "Set .panel max-width 300px, box-sizing border-box and overflow auto.",
      "starter": {
        "html": "<div class=\"panel\">Content</div>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": ".panel",
          "kind": "style",
          "value": "300px",
          "property": "maxWidth"
        },
        {
          "selector": ".panel",
          "kind": "style",
          "value": "border-box",
          "property": "boxSizing"
        },
        {
          "selector": ".panel",
          "kind": "style",
          "value": "auto",
          "property": "overflowX"
        }
      ],
      "questions": [
        [
          "Which includes padding in the declared width?",
          [
            "box-sizing: border-box",
            "display: block",
            "overflow: hidden",
            "width: auto"
          ],
          0
        ],
        [
          "Which caps width?",
          [
            "max-width",
            "min-width",
            "line-height",
            "margin"
          ],
          0
        ],
        [
          "What does inline-block allow?",
          [
            "Width and height while flowing inline",
            "Only text",
            "No padding",
            "Only grid children"
          ],
          0
        ],
        [
          "Which property governs excess content?",
          [
            "overflow",
            "color",
            "font-family",
            "border-radius"
          ],
          0
        ]
      ]
    },
    {
      "title": "Flexbox in detail",
      "teach": "Flexbox has a main axis (row by default) and a cross axis. justify-content distributes along the main axis, align-items along the cross axis. flex-wrap allows more lines. flex: 1 lets items share free space. gap separates children without individual margins. Put these properties on the correct element: display and gap on the container; flex on children.",
      "example": {
        "html": "<div class=\"bar\"><div>Left</div><div>Right</div></div>",
        "css": " .bar { display:flex; justify-content: space-between; align-items:center; gap:12px; flex-wrap:wrap; }\n.bar div { flex:1; background:lavender; }",
        "js": ""
      },
      "task": "Set .bar to flex, justify-content space-between, align-items center and gap 10px.",
      "starter": {
        "html": "<div class=\"bar\"><div>A</div><div>B</div></div>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": ".bar",
          "kind": "style",
          "value": "flex",
          "property": "display"
        },
        {
          "selector": ".bar",
          "kind": "style",
          "value": "space-between",
          "property": "justifyContent"
        },
        {
          "selector": ".bar",
          "kind": "style",
          "value": "center",
          "property": "alignItems"
        },
        {
          "selector": ".bar",
          "kind": "style",
          "value": "10px",
          "property": "gap"
        }
      ],
      "questions": [
        [
          "Which aligns along the main axis?",
          [
            "justify-content",
            "align-items",
            "font-size",
            "border"
          ],
          0
        ],
        [
          "Which allows flex items to wrap?",
          [
            "flex-wrap: wrap",
            "display: wrap",
            "gap: wrap",
            "position: wrap"
          ],
          0
        ],
        [
          "Where is display:flex placed?",
          [
            "On the container",
            "On the HTML file name",
            "On every child only",
            "In JavaScript comments"
          ],
          0
        ],
        [
          "What does flex:1 on a child allow?",
          [
            "Sharing available space",
            "Deleting the child",
            "Changing its tag",
            "Setting text color"
          ],
          0
        ]
      ]
    },
    {
      "title": "Grid, breakpoints and responsive design",
      "teach": "Grid lays out rows and columns. grid-template-columns: repeat(2, 1fr) creates two equally flexible tracks. gap separates tracks. Use a media query such as @media (max-width: 600px) to change layout when the viewport narrows. Start with a usable narrow layout and add columns when space permits. Resize the preview or browser to test.",
      "example": {
        "html": "<div class=\"grid\"><div>A</div><div>B</div><div>C</div></div>",
        "css": " .grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:12px; }\n@media (max-width:600px) { .grid { grid-template-columns:1fr; } }",
        "js": ""
      },
      "task": "Create a grid with gap 14px; add a media query that changes from two columns to one at 600px.",
      "starter": {
        "html": "<div class=\"grid\"><div>A</div><div>B</div></div>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": ".grid",
          "kind": "style",
          "value": "grid",
          "property": "display"
        },
        {
          "selector": ".grid",
          "kind": "style",
          "value": "14px",
          "property": "gap"
        }
      ],
      "questions": [
        [
          "Which unit is a flexible grid fraction?",
          [
            "fr",
            "kg",
            "ms",
            "deg"
          ],
          0
        ],
        [
          "What does a max-width media query test?",
          [
            "Viewport width",
            "File length",
            "Color",
            "Number of buttons"
          ],
          0
        ],
        [
          "Which property defines grid columns?",
          [
            "grid-template-columns",
            "grid-column-color",
            "flex-wrap",
            "font-size"
          ],
          0
        ],
        [
          "Why test narrow layouts?",
          [
            "Avoid overflowing small screens",
            "Increase file size",
            "Remove all CSS",
            "Change HTML syntax"
          ],
          0
        ]
      ]
    },
    {
      "title": "States, position and motion",
      "teach": "position: relative creates a positioning reference for absolute descendants; absolute removes a box from normal flow. sticky can keep a heading visible while scrolling; fixed is relative to the viewport in typical layouts. Use :hover and :focus-visible for interactive states. transition can animate property changes; respect prefers-reduced-motion. Keep readable contrast and visible focus.",
      "example": {
        "html": "<div class=\"card\"><span class=\"tag\">New</span><button>Try</button></div>",
        "css": " .card { position:relative; padding:30px; }\n.tag { position:absolute; top:0; right:0; }\nbutton:hover { background: gold; }\nbutton:focus-visible { outline:3px solid blue; }\n@media (prefers-reduced-motion:reduce) { * { transition:none; } }",
        "js": ""
      },
      "task": "Position .tag absolutely at top 0 and right 0 inside .card positioned relative.",
      "starter": {
        "html": "<div class=\"card\"><span class=\"tag\">New</span></div>",
        "css": "",
        "js": ""
      },
      "checks": [
        {
          "selector": ".card",
          "kind": "style",
          "value": "relative",
          "property": "position"
        },
        {
          "selector": ".tag",
          "kind": "style",
          "value": "absolute",
          "property": "position"
        },
        {
          "selector": ".tag",
          "kind": "style",
          "value": "0px",
          "property": "top"
        },
        {
          "selector": ".tag",
          "kind": "style",
          "value": "0px",
          "property": "right"
        }
      ],
      "questions": [
        [
          "What provides a reference for an absolute child?",
          [
            "A positioned ancestor",
            "A font family",
            "The file extension",
            "A comment"
          ],
          0
        ],
        [
          "Which state targets keyboard focus indicators?",
          [
            "focus-visible",
            "hover-only",
            "visited-only",
            "active-file"
          ],
          0
        ],
        [
          "What is prefers-reduced-motion for?",
          [
            "Respect a user's motion preference",
            "Turn off JavaScript",
            "Hide all content",
            "Resize the file"
          ],
          0
        ],
        [
          "Which position removes an element from normal flow?",
          [
            "absolute",
            "static",
            "relative",
            "sticky"
          ],
          0
        ]
      ]
    }
  ]
];
