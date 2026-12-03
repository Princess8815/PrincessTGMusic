export const FOUNDATION_PAGES = [
  {
    "title": "Download Visual Studio Code",
    "teach": "Start here. Visual Studio Code (VS Code) is a free editor for writing plain-text code; a browser displays your website. Use the download link on this page. Windows: choose User Installer (normally x64), open the downloaded .exe, accept the license and defaults, and launch VS Code. Mac: download the macOS build, unzip if needed, and move Visual Studio Code to Applications. Linux: choose the package for your distribution or use your software manager.\n\nAlternative: use the school's browser playground without installing anything. Windows Notepad (Save As → All files) or macOS TextEdit (Format → Make Plain Text) also works. Do not use Word. You need no Node.js, Git, paid program, extensions or web server.",
    "example": {
      "html": "",
      "css": "",
      "js": ""
    },
    "task": "Install or open your chosen editor, or choose the built-in playground.",
    "starter": null,
    "checks": [],
    "questions": [
      [
        "What is VS Code?",
        [
          "A text editor",
          "A web browser",
          "A language",
          "A server"
        ],
        0
      ],
      [
        "What is required for the playground?",
        [
          "A browser",
          "Git",
          "Node.js",
          "A paid editor"
        ],
        0
      ]
    ]
  },
  {
    "title": "Make a folder for your website",
    "teach": "A folder holds files and other folders. Create a folder named my-first-website in Documents or Desktop. Windows: open File Explorer, right-click empty space → New → Folder. Mac: open Finder → File → New Folder. In VS Code choose File → Open Folder, then select it. You can also create the folder from the Open Folder dialog. The Explorer pane shows the files inside. In the playground the three editor panels stand in for files, so a folder is optional.",
    "example": {
      "html": "",
      "css": "",
      "js": ""
    },
    "task": "Create and open your project folder using either approach, or identify the three playground panels.",
    "starter": null,
    "checks": [],
    "questions": [
      [
        "What is a folder for?",
        [
          "Organizing files",
          "Running JavaScript",
          "Styling text",
          "Opening a tag"
        ],
        0
      ],
      [
        "Which VS Code menu opens a project folder?",
        [
          "File → Open Folder",
          "Edit → Copy",
          "Help → About",
          "View → Zoom"
        ],
        0
      ]
    ]
  },
  {
    "title": "Create and save index.html",
    "teach": "In VS Code's Explorer click New File, type index.html, and press Enter. The part after the dot is the extension. .html identifies an HTML document. On Windows turn on File Explorer → View → Show → File name extensions so you don't accidentally make index.html.txt. In Notepad choose Save As → All files and UTF-8. Ctrl+S (Cmd+S on Mac) saves changes. Double-click index.html in the folder to open in the browser. After editing, save and refresh (Ctrl+R or Cmd+R).",
    "example": {
      "html": "<p>Hello!</p>",
      "css": "",
      "js": ""
    },
    "task": "Type the example in your file or HTML editor. Run it. Change the text to My first page.",
    "starter": {
      "html": "<p>Hello!</p>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "p",
        "kind": "text",
        "value": "My first page"
      }
    ],
    "questions": [
      [
        "Which is an HTML filename?",
        [
          "index.html",
          "index.html.txt",
          "index.css",
          "index.js"
        ],
        0
      ],
      [
        "After editing a local file, what do you do?",
        [
          "Save and refresh",
          "Reinstall the editor",
          "Delete the folder",
          "Rename to .exe"
        ],
        0
      ]
    ]
  },
  {
    "title": "Tags and elements",
    "teach": "HTML means HyperText Markup Language. An element usually has a starting tag, content and closing tag. In <p>Hello!</p>, <p> opens the paragraph, Hello! is content and </p> closes it. Angle brackets surround tag names; the slash marks a closing tag. h1 is a main heading, h2 a section heading. HTML describes content, not calculations.",
    "example": {
      "html": "<h1>My website</h1>\n<p>This is a paragraph.</p>",
      "css": "",
      "js": ""
    },
    "task": "Create an h1 saying Welcome and a p saying I am learning HTML.",
    "starter": {
      "html": "<h1>Change me</h1>\n<p>Change me too</p>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "h1",
        "kind": "text",
        "value": "Welcome"
      },
      {
        "selector": "p",
        "kind": "text",
        "value": "I am learning HTML"
      }
    ],
    "questions": [
      [
        "What does </p> do?",
        [
          "Closes a paragraph",
          "Opens a paragraph",
          "Starts CSS",
          "Deletes text"
        ],
        0
      ],
      [
        "Which is a main heading?",
        [
          "<h1>",
          "<p>",
          "<button>",
          "<img>"
        ],
        0
      ]
    ]
  },
  {
    "title": "A complete HTML document",
    "teach": "A full file starts with <!doctype html>, then <html lang=\"en\">, <head> and <body>. The head contains information about the page, including <meta charset=\"utf-8\">, <title> and links. The body contains visible content. The title appears in the browser tab. A viewport meta tag helps mobile pages size properly. The playground supplies the outer document; type only body contents there.\n\nComplete local file:\n<!doctype html>\n<html lang=\"en\">\n  <head>\n    <meta charset=\"utf-8\">\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n    <title>My first website</title>\n  </head>\n  <body>\n    <h1>Hello!</h1>\n  </body>\n</html>",
    "example": {
      "html": "<h1>Hello!</h1>",
      "css": "",
      "js": ""
    },
    "task": "Create the full local file if using VS Code. In the playground make a heading My complete page.",
    "starter": {
      "html": "<h1></h1>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "h1",
        "kind": "text",
        "value": "My complete page"
      }
    ],
    "questions": [
      [
        "Where do visible paragraphs belong?",
        [
          "body",
          "head",
          "title",
          "doctype"
        ],
        0
      ],
      [
        "What does title set?",
        [
          "The browser tab title",
          "Paragraph color",
          "File extension",
          "Button text"
        ],
        0
      ],
      [
        "What does doctype tell the browser?",
        [
          "Use modern HTML",
          "Load JavaScript",
          "Add a heading",
          "Make text bold"
        ],
        0
      ]
    ]
  },
  {
    "title": "Text and emphasis",
    "teach": "Use h1–h6 for heading levels, p for paragraphs, strong for important text and em for emphasis. br is a line break and is a void element, meaning it has no closing tag. <!-- note --> is a comment that is not displayed. Nest elements correctly: close the innermost element first. Indent nested tags.",
    "example": {
      "html": "<h1>About me</h1>\n<p>I like <strong>coding</strong> and <em>learning</em>.<br>Welcome!</p>\n<!-- A note -->",
      "css": "",
      "js": ""
    },
    "task": "Write a paragraph containing strong text Important, em text Practice and a br.",
    "starter": {
      "html": "<p></p>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "p strong",
        "kind": "text",
        "value": "Important"
      },
      {
        "selector": "p em",
        "kind": "text",
        "value": "Practice"
      },
      {
        "selector": "p br",
        "kind": "exists",
        "value": true
      }
    ],
    "questions": [
      [
        "Which tag indicates important text?",
        [
          "strong",
          "br",
          "head",
          "li"
        ],
        0
      ],
      [
        "Which tag has no closing tag?",
        [
          "br",
          "p",
          "strong",
          "h1"
        ],
        0
      ]
    ]
  },
  {
    "title": "Attributes, links and images",
    "teach": "An attribute gives an element extra information. Write attributes in the opening tag, usually name=\"value\". An anchor a uses href for a destination; img uses src for an image path and alt for a text alternative. img is void. Relative paths such as images/cat.png start from the current file's folder. The playground blocks remote images and navigation for safety; local files can use their real relative paths.",
    "example": {
      "html": "<a href=\"#about\">About</a>\n<p id=\"about\">About this page</p>\n<img src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40'%3E%3Crect width='80' height='40' fill='purple'/%3E%3C/svg%3E\" alt=\"Purple rectangle\">",
      "css": "",
      "js": ""
    },
    "task": "Create an anchor named Home with href=\"#home\" and an image with alt=\"My picture\". You may use the example image data.",
    "starter": {
      "html": "<a>Home</a>\n<img src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40' fill='blue'/%3E%3C/svg%3E\">",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "a",
        "kind": "attr",
        "value": "#home",
        "property": "href"
      },
      {
        "selector": "img",
        "kind": "attr",
        "value": "My picture",
        "property": "alt"
      }
    ],
    "questions": [
      [
        "Which attribute gives a link its destination?",
        [
          "href",
          "src",
          "alt",
          "class"
        ],
        0
      ],
      [
        "What does alt provide?",
        [
          "A text alternative for an image",
          "A font color",
          "A link destination",
          "A JavaScript variable"
        ],
        0
      ]
    ]
  },
  {
    "title": "Lists and tables",
    "teach": "ul is an unordered list; ol is an ordered list. Each item is li. A table uses tr for rows, th for header cells and td for data cells. A caption describes a table. Tables represent data, not general layout.",
    "example": {
      "html": "<ul><li>HTML</li><li>CSS</li></ul>\n<ol><li>Save</li><li>Refresh</li></ol>\n<table><caption>Scores</caption><tr><th>Name</th><th>Score</th></tr><tr><td>Alex</td><td>10</td></tr></table>",
      "css": "",
      "js": ""
    },
    "task": "Make an ordered list with first item HTML and second CSS; add a table with header Name and a data cell Alex.",
    "starter": {
      "html": "<ol></ol>\n<table></table>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "ol li:first-child",
        "kind": "text",
        "value": "HTML"
      },
      {
        "selector": "ol li:nth-child(2)",
        "kind": "text",
        "value": "CSS"
      },
      {
        "selector": "table th",
        "kind": "text",
        "value": "Name"
      },
      {
        "selector": "table td",
        "kind": "text",
        "value": "Alex"
      }
    ],
    "questions": [
      [
        "Which tag makes a numbered list?",
        [
          "ol",
          "ul",
          "li",
          "p"
        ],
        0
      ],
      [
        "Which tag makes a table header cell?",
        [
          "th",
          "td",
          "tr",
          "table"
        ],
        0
      ]
    ]
  },
  {
    "title": "Containers and semantic structure",
    "teach": "div is a generic block container and span a generic inline container. Semantic tags describe their purpose: header, nav, main, section, article, aside and footer. Use a single main for the central content. Good structure helps readers and assistive technology. Elements can contain other elements.",
    "example": {
      "html": "<header><h1>My site</h1></header>\n<nav><a href=\"#content\">Content</a></nav>\n<main id=\"content\"><section><h2>News</h2><p>Hi <span>there</span>.</p></section></main>\n<footer>Made by me</footer>",
      "css": "",
      "js": ""
    },
    "task": "Make a header, main containing a section and a footer. Put News in the section's h2.",
    "starter": {
      "html": "<header></header>\n<main></main>\n<footer></footer>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "header",
        "kind": "exists",
        "value": true
      },
      {
        "selector": "main section h2",
        "kind": "text",
        "value": "News"
      },
      {
        "selector": "footer",
        "kind": "exists",
        "value": true
      }
    ],
    "questions": [
      [
        "Which element contains the central content?",
        [
          "main",
          "head",
          "meta",
          "span"
        ],
        0
      ],
      [
        "Which is a generic inline container?",
        [
          "span",
          "div",
          "main",
          "footer"
        ],
        0
      ]
    ]
  },
  {
    "title": "Forms, labels and buttons",
    "teach": "A form groups controls. label for must match the input's id. input is void; type selects the control, such as text, number, checkbox or email. textarea holds longer text. select contains option elements. button type=\"button\" is a normal button; type=\"submit\" submits a form. Labels are important for keyboard and screen-reader access.",
    "example": {
      "html": "<form>\n  <label for=\"name\">Name</label>\n  <input id=\"name\" type=\"text\">\n  <label for=\"color\">Color</label>\n  <select id=\"color\"><option>Blue</option><option>Pink</option></select>\n  <button type=\"button\">Try it</button>\n</form>",
      "css": "",
      "js": ""
    },
    "task": "Add a label for age, a number input with id age, and a button with type button.",
    "starter": {
      "html": "<form></form>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "label",
        "kind": "attr",
        "value": "age",
        "property": "for"
      },
      {
        "selector": "#age",
        "kind": "attr",
        "value": "number",
        "property": "type"
      },
      {
        "selector": "button",
        "kind": "attr",
        "value": "button",
        "property": "type"
      }
    ],
    "questions": [
      [
        "What connects a label to an input?",
        [
          "Matching for and id",
          "Matching colors",
          "Matching tag names",
          "Matching placeholders"
        ],
        0
      ],
      [
        "Which input type is for numbers?",
        [
          "number",
          "text-only",
          "paragraph",
          "button-text"
        ],
        0
      ]
    ]
  },
  {
    "title": "Create and link style.css",
    "teach": "CSS means Cascading Style Sheets. It controls appearance. Create style.css next to index.html using New File or your plain-text editor. In index.html's head add <link rel=\"stylesheet\" href=\"style.css\">. Save both files and refresh. If you choose a css subfolder, the href must be css/style.css. The playground links the CSS panel automatically. A CSS rule looks like p { color: red; }: p is the selector, color the property, red the value; braces contain declarations and semicolons separate them.",
    "example": {
      "html": "<p>Hello CSS!</p>",
      "css": "p { color: red; }",
      "js": ""
    },
    "task": "Make all paragraphs blue using a CSS rule. In a local file add the link above.",
    "starter": {
      "html": "<p>Hello CSS!</p>",
      "css": "p { color: red; }",
      "js": ""
    },
    "checks": [
      {
        "selector": "p",
        "kind": "style",
        "value": "rgb(0, 0, 255)",
        "property": "color"
      }
    ],
    "questions": [
      [
        "Where does the stylesheet link belong?",
        [
          "In head",
          "Inside a CSS rule",
          "Inside a paragraph",
          "In script.js"
        ],
        0
      ],
      [
        "Which CSS part chooses the element?",
        [
          "Selector",
          "Value",
          "Semicolon",
          "Folder"
        ],
        0
      ]
    ]
  },
  {
    "title": "Element selectors and text styling",
    "teach": "A tag selector like h1 targets all h1 elements. color changes text, background-color changes background, font-size changes size, font-family changes typeface and text-align changes alignment. Use units such as px, rem and %. A CSS comment is /* note */.",
    "example": {
      "html": "<h1>CSS is fun</h1>\n<p>Read me</p>",
      "css": "h1 { color: purple; font-size: 32px; }\np { text-align: center; }",
      "js": ""
    },
    "task": "Make the h1 30px and centered; make p green.",
    "starter": {
      "html": "<h1>Style me</h1>\n<p>And me</p>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "h1",
        "kind": "style",
        "value": "30px",
        "property": "fontSize"
      },
      {
        "selector": "h1",
        "kind": "style",
        "value": "center",
        "property": "textAlign"
      },
      {
        "selector": "p",
        "kind": "style",
        "value": "rgb(0, 128, 0)",
        "property": "color"
      }
    ],
    "questions": [
      [
        "Which property changes text size?",
        [
          "font-size",
          "size-text",
          "width",
          "color"
        ],
        0
      ],
      [
        "Which aligns text?",
        [
          "text-align",
          "font-family",
          "background",
          "margin"
        ],
        0
      ]
    ]
  },
  {
    "title": "Classes and IDs",
    "teach": "A class is reusable: <p class=\"note\"> and .note { ... }. Several elements can share a class and an element may have several classes separated by spaces. An ID identifies one element: <p id=\"welcome\"> and #welcome { ... }. An ID should be unique. A tag selector has no dot or #. IDs are also useful for JavaScript. More specific selectors can override less specific ones.",
    "example": {
      "html": "<p class=\"note\">One</p>\n<p class=\"note\" id=\"welcome\">Two</p>",
      "css": "p { color: black; }\n.note { color: blue; }\n#welcome { color: purple; }",
      "js": ""
    },
    "task": "Make two elements with class card have yellow backgrounds. Give one id featured and red text.",
    "starter": {
      "html": "<p class=\"card\">One</p>\n<p class=\"card\" id=\"featured\">Two</p>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": ".card:first-child",
        "kind": "style",
        "value": "rgb(255, 255, 0)",
        "property": "backgroundColor"
      },
      {
        "selector": "#featured",
        "kind": "style",
        "value": "rgb(255, 255, 0)",
        "property": "backgroundColor"
      },
      {
        "selector": "#featured",
        "kind": "style",
        "value": "rgb(255, 0, 0)",
        "property": "color"
      }
    ],
    "questions": [
      [
        "How do you select class card?",
        [
          ".card",
          "#card",
          "card()",
          "@card"
        ],
        0
      ],
      [
        "How do you select id featured?",
        [
          "#featured",
          ".featured",
          "featured()",
          "@featured"
        ],
        0
      ]
    ]
  },
  {
    "title": "Box model, spacing and borders",
    "teach": "Every element has content, padding, border and margin. Padding is space inside the border; margin is space outside. width and height set dimensions; box-sizing: border-box includes padding and border in the width. border-radius rounds corners. Set a border with width, style and color.",
    "example": {
      "html": "<div class=\"box\">A card</div>",
      "css": " .box { width: 180px; padding: 16px; border: 2px solid purple; margin: 10px; border-radius: 8px; box-sizing: border-box; }",
      "js": ""
    },
    "task": "Give .box padding 20px, margin 12px, a solid border and radius 10px.",
    "starter": {
      "html": "<div class=\"box\">My card</div>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": ".box",
        "kind": "style",
        "value": "20px",
        "property": "paddingTop"
      },
      {
        "selector": ".box",
        "kind": "style",
        "value": "12px",
        "property": "marginTop"
      },
      {
        "selector": ".box",
        "kind": "style",
        "value": "solid",
        "property": "borderTopStyle"
      },
      {
        "selector": ".box",
        "kind": "style",
        "value": "10px",
        "property": "borderTopLeftRadius"
      }
    ],
    "questions": [
      [
        "Space inside the border is called what?",
        [
          "Padding",
          "Margin",
          "Selector",
          "Class"
        ],
        0
      ],
      [
        "Which rounds corners?",
        [
          "border-radius",
          "border-width",
          "font-size",
          "display"
        ],
        0
      ]
    ]
  },
  {
    "title": "Flexbox, grid and responsive layout",
    "teach": "display: flex arranges children in a row by default; flex-direction: column stacks them. gap creates spacing between children. justify-content aligns along the main axis; align-items aligns across it. Grid uses display: grid and grid-template-columns. Use max-width and flexible units to avoid overflowing small screens. A media query can change rules at narrower widths.",
    "example": {
      "html": "<div class=\"row\"><div>A</div><div>B</div><div>C</div></div>",
      "css": " .row { display: flex; gap: 12px; flex-wrap: wrap; }\n.row div { padding: 8px; background: lavender; }",
      "js": ""
    },
    "task": "Make .row a flex container with 16px gap and column direction.",
    "starter": {
      "html": "<div class=\"row\"><div>A</div><div>B</div></div>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": ".row",
        "kind": "style",
        "value": "flex",
        "property": "display"
      },
      {
        "selector": ".row",
        "kind": "style",
        "value": "16px",
        "property": "gap"
      },
      {
        "selector": ".row",
        "kind": "style",
        "value": "column",
        "property": "flexDirection"
      }
    ],
    "questions": [
      [
        "Which turns on flexbox?",
        [
          "display: flex",
          "layout: flex",
          "flex: display",
          "position: flex"
        ],
        0
      ],
      [
        "Which sets space between flex/grid items?",
        [
          "gap",
          "color",
          "font-weight",
          "title"
        ],
        0
      ]
    ]
  },
  {
    "title": "Hover, focus and CSS cascade",
    "teach": "A pseudo-class selects a state: button:hover applies when a mouse hovers; button:focus-visible indicates keyboard focus. Keep focus visible. A descendant selector such as .card p selects paragraphs inside .card. When specificity is equal, a later rule wins. Avoid !important when normal selectors suffice.",
    "example": {
      "html": "<div class=\"card\"><p>Inside</p><button>Try focus</button></div>\n<p>Outside</p>",
      "css": " .card p { color: purple; }\nbutton:hover { background: gold; }\nbutton:focus-visible { outline: 3px solid blue; }",
      "js": ""
    },
    "task": "Make only paragraphs inside .card blue. Leave the outside paragraph red.",
    "starter": {
      "html": "<div class=\"card\"><p>Inside</p></div><p id=\"outside\">Outside</p>",
      "css": "p { color: red; }",
      "js": ""
    },
    "checks": [
      {
        "selector": ".card p",
        "kind": "style",
        "value": "rgb(0, 0, 255)",
        "property": "color"
      },
      {
        "selector": "#outside",
        "kind": "style",
        "value": "rgb(255, 0, 0)",
        "property": "color"
      }
    ],
    "questions": [
      [
        "Which selector finds a hovered button?",
        [
          "button:hover",
          "button.hover",
          "button#hover",
          "hover(button)"
        ],
        0
      ],
      [
        "Which selects p inside .card?",
        [
          ".card p",
          "p.card-only",
          "card#p",
          "p + .card"
        ],
        0
      ]
    ]
  },
  {
    "title": "Create and link script.js",
    "teach": "JavaScript is a programming language that adds behavior. Make script.js next to index.html and style.css. In head add <script src=\"script.js\" defer></script>. defer lets the browser read the HTML before executing your code. If using a js subfolder, use js/script.js. The playground automatically runs its JavaScript panel after HTML. Use console.log('Hello!'); to display a message in the console. Open local developer tools with F12 or Ctrl+Shift+I (Mac Cmd+Option+I) and choose Console. Strings use matching quotes.",
    "example": {
      "html": "<p>Open the console.</p>",
      "css": "",
      "js": "console.log('Hello!');"
    },
    "task": "Print Ready to code in the console. Also make the paragraph say Ready to code using HTML.",
    "starter": {
      "html": "<p></p>",
      "css": "",
      "js": "console.log('Hello!');"
    },
    "checks": [
      {
        "selector": "p",
        "kind": "text",
        "value": "Ready to code"
      },
      {
        "selector": "",
        "kind": "log",
        "value": "Ready to code"
      }
    ],
    "questions": [
      [
        "Which file normally holds JavaScript?",
        [
          "script.js",
          "style.css",
          "index.html",
          "script.png"
        ],
        0
      ],
      [
        "What does defer do?",
        [
          "Waits until HTML is parsed",
          "Deletes CSS",
          "Makes a button blue",
          "Creates a folder"
        ],
        0
      ]
    ]
  },
  {
    "title": "Connect JavaScript to HTML",
    "teach": "The DOM is the browser's representation of the HTML. document.querySelector('#message') finds the element with id message. .textContent changes its text. The dot accesses a property; parentheses pass a value to a function; quotes make a string. A semicolon ends a statement. If the selector cannot find an element, it returns null; check spelling and IDs.",
    "example": {
      "html": "<p id=\"message\">Before</p>",
      "css": "",
      "js": "document.querySelector('#message').textContent = 'After';"
    },
    "task": "Use JavaScript to change #message from Before to Hello JavaScript.",
    "starter": {
      "html": "<p id=\"message\">Before</p>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "#message",
        "kind": "text",
        "value": "Hello JavaScript"
      }
    ],
    "questions": [
      [
        "What does querySelector('#message') find?",
        [
          "The element with id message",
          "Every CSS file",
          "A folder",
          "A number"
        ],
        0
      ],
      [
        "Which property changes visible text safely?",
        [
          "textContent",
          "fontSize",
          "href",
          "id"
        ],
        0
      ]
    ]
  },
  {
    "title": "Make a button respond",
    "teach": "An event is something that happens, such as a click. addEventListener('click', function () { ... }) registers code to run later. The braces contain the actions. Select the button first, then change an element inside the listener. A native button works with mouse and keyboard. This is your first interactive web page.",
    "example": {
      "html": "<button id=\"go\">Click me</button>\n<p id=\"message\">Waiting</p>",
      "css": "",
      "js": "document.querySelector('#go').addEventListener('click', function () {\n  document.querySelector('#message').textContent = 'Clicked!';\n});"
    },
    "task": "Make #go change #message to It works! only after clicking.",
    "starter": {
      "html": "<button id=\"go\">Click</button><p id=\"message\">Waiting</p>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "#message",
        "kind": "text",
        "value": "Waiting"
      },
      {
        "selector": "#message",
        "kind": "text",
        "value": "It works!",
        "click": "#go"
      }
    ],
    "questions": [
      [
        "What event fires when a button is clicked?",
        [
          "click",
          "style",
          "folder",
          "doctype"
        ],
        0
      ],
      [
        "When does the listener's code run?",
        [
          "When the event happens",
          "Only while typing HTML",
          "Before the page exists",
          "When the folder is deleted"
        ],
        0
      ]
    ]
  },
  {
    "title": "Put your first website together",
    "teach": "Your project now has three files: index.html for content, style.css for appearance and script.js for behavior. The local index.html links both files in head using link and script defer. The playground provides these connections. Save all files, open index.html, click the button and check the console. If something fails, check file extensions, paths, closing tags, selector spelling and quote pairs.",
    "example": {
      "html": "<main class=\"card\"><h1>My first site</h1><p id=\"message\">Welcome</p><button id=\"go\">Say hello</button></main>",
      "css": " .card { padding: 20px; background: lavender; }\nh1 { color: purple; }",
      "js": "document.querySelector('#go').addEventListener('click', function () { document.querySelector('#message').textContent = 'Hello!'; });"
    },
    "task": "Build a small page: h1 My project; a .card with padding 20px; a button #go that changes #message to Success!.",
    "starter": {
      "html": "<main class=\"card\"><h1></h1><p id=\"message\">Waiting</p><button id=\"go\">Try</button></main>",
      "css": "",
      "js": ""
    },
    "checks": [
      {
        "selector": "h1",
        "kind": "text",
        "value": "My project"
      },
      {
        "selector": ".card",
        "kind": "style",
        "value": "20px",
        "property": "paddingTop"
      },
      {
        "selector": "#message",
        "kind": "text",
        "value": "Success!",
        "click": "#go"
      }
    ],
    "questions": [
      [
        "Which file controls behavior?",
        [
          "script.js",
          "style.css",
          "index.html",
          "image.png"
        ],
        0
      ],
      [
        "If CSS does not load, what should you check first?",
        [
          "The href and filename",
          "The monitor brightness",
          "The number of browser tabs",
          "The computer clock"
        ],
        0
      ]
    ]
  }
];
