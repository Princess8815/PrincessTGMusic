export const GRADUATION_QUESTIONS = [
  [
    "Which local file belongs in the browser address bar for a basic website?",
    [
      "index.html",
      "style.css",
      "script.js",
      "A .txt file containing rich text"
    ],
    0
  ],
  [
    "A stylesheet in the css folder is not loading. Which href is correct from root index.html?",
    [
      "css/style.css",
      "../style.css",
      "style.js",
      "index.html/style.css"
    ],
    0
  ],
  [
    "A script in head accesses HTML before it is parsed. What attribute helps?",
    [
      "defer",
      "alt",
      "rel",
      "scope"
    ],
    0
  ],
  [
    "A class called banner should have a blue background. Which rule is correct?",
    [
      ".banner { background-color: blue; }",
      "#banner { color: blue; }",
      "banner() { blue }",
      "<banner color=blue>"
    ],
    0
  ],
  [
    "A button should update a paragraph after a click. Which approach works?",
    [
      "Register a click listener that changes textContent",
      "Put a calculation in alt",
      "Use a CSS comment",
      "Rename the folder"
    ],
    0
  ],
  [
    "A link from pages/about.html to the root index.html needs which path?",
    [
      "../index.html",
      "pages/index.html",
      "./pages/index.html",
      "index.css"
    ],
    0
  ],
  [
    "Which markup associates a label with an input called amount?",
    [
      "<label for=\"amount\">Amount</label><input id=\"amount\">",
      "<label id=\"amount\">Amount</label><input class=\"amount\">",
      "<label>Amount</label><input placeholder=\"amount\">",
      "<label name=\"amount\">Amount</label><input type=\"amount\">"
    ],
    0
  ],
  [
    "A purely decorative image conveys no information. Which alt is appropriate?",
    [
      "alt=\"\"",
      "alt=\"picture image picture\"",
      "alt=\"https://example.com\"",
      "alt=\"undefined\""
    ],
    0
  ],
  [
    "Which structure identifies column headers in a data table?",
    [
      "<th scope=\"col\">Price</th>",
      "<td class=\"heading\">Price</td>",
      "<p>Price</p>",
      "<tr alt=\"Price\">"
    ],
    0
  ],
  [
    "A FAQ should expand without JavaScript. Which structure is appropriate?",
    [
      "details with summary",
      "Two divs only",
      "A title tag",
      "A hidden image"
    ],
    0
  ],
  [
    "Two equal-specificity CSS rules set color. Which wins under normal cascade rules?",
    [
      "The later rule",
      "The first rule always",
      "The longer filename",
      "The element with most text"
    ],
    0
  ],
  [
    "A card with width 200px, padding and border should stay 200px wide. Which property?",
    [
      "box-sizing: border-box",
      "overflow: hidden",
      "display: inline",
      "position: fixed"
    ],
    0
  ],
  [
    "A horizontal flex bar should distribute items across its main axis. Which property?",
    [
      "justify-content",
      "align-items",
      "font-weight",
      "text-decoration"
    ],
    0
  ],
  [
    "A narrow screen needs a single grid column instead of two. Which is appropriate?",
    [
      "@media (max-width: 600px) with grid-template-columns: 1fr",
      "A JavaScript variable named narrow",
      "A new HTML doctype",
      "font-size: 600px"
    ],
    0
  ],
  [
    "Which rule respects people who prefer less animation?",
    [
      "@media (prefers-reduced-motion: reduce)",
      "@media (min-height: 0px) only",
      "a:hover only",
      "@font-face"
    ],
    0
  ],
  [
    "What does const prevent in const items = [1,2]?",
    [
      "Reassigning the variable to a different value",
      "Changing any array item",
      "Reading the array",
      "Calling push on it"
    ],
    0
  ],
  [
    "What is (4 + 6) / 2 + 3 ** 2?",
    [
      "14",
      "25",
      "9",
      "19"
    ],
    0
  ],
  [
    "What does Number('6') + 4 produce?",
    [
      "10",
      "'64'",
      "NaN",
      "'10'"
    ],
    0
  ],
  [
    "What does `${2 + 3} apples` produce?",
    [
      "'5 apples'",
      "'2 + 3 apples'",
      "8",
      "NaN"
    ],
    0
  ],
  [
    "Which is the best way to display a currency amount with two decimal places?",
    [
      "Format the final result with toFixed(2)",
      "Round every intermediate result to an integer",
      "Treat all numeric input as text",
      "Use Math.floor on every input"
    ],
    0
  ],
  [
    "What is 8 !== '8'?",
    [
      "true",
      "false",
      "8",
      "undefined"
    ],
    0
  ],
  [
    "Which rejects values outside 1 through 10?",
    [
      "n < 1 || n > 10",
      "n < 1 && n > 10",
      "n >= 1 && n <= 10",
      "1 < n < 10"
    ],
    0
  ],
  [
    "What will a grade check do if score=95 and the first branch is score>=80?",
    [
      "Run the first matching branch",
      "Automatically select the >=90 branch later",
      "Run all branches",
      "Return undefined always"
    ],
    0
  ],
  [
    "Which correctly validates a raw numeric string including empty input?",
    [
      "raw.trim() !== '' && Number.isFinite(Number(raw))",
      "Number(raw) !== 0",
      "raw.length > 1 only",
      "typeof raw === 'number'"
    ],
    0
  ],
  [
    "A switch case must not run the following case. Which statement helps?",
    [
      "break",
      "const",
      "continue always",
      "else"
    ],
    0
  ],
  [
    "function f(a,b){return a+b;} What is f(6,9)?",
    [
      "15",
      "69",
      "undefined",
      "54"
    ],
    0
  ],
  [
    "A function should calculate a result for use elsewhere. Which statement is needed?",
    [
      "return result;",
      "console.log(result); alone",
      "result.css;",
      "break result;"
    ],
    0
  ],
  [
    "A let variable is declared inside a function. Where is it accessible?",
    [
      "Within its scope in that function",
      "Every script file automatically",
      "Inside CSS only",
      "In every browser tab"
    ],
    0
  ],
  [
    "What does const f = x => x * 3; return for f(7)?",
    [
      "21",
      "10",
      "49",
      "undefined"
    ],
    0
  ],
  [
    "Why keep calculation functions separate from DOM updates?",
    [
      "They can be tested independently",
      "It disables the console",
      "It prevents all browser errors",
      "It makes CSS unnecessary"
    ],
    0
  ],
  [
    "What is the last value of [5,7,9,11] using arr[arr.length - 1]?",
    [
      "11",
      "9",
      "undefined",
      "5"
    ],
    0
  ],
  [
    "After arr=[1,2]; arr.push(3); arr.shift(); what is arr?",
    [
      "[2,3]",
      "[1,2,3]",
      "[1,3]",
      "[3]"
    ],
    0
  ],
  [
    "Which expression reads the property named by key in obj?",
    [
      "obj[key]",
      "obj.key always",
      "key.obj",
      "obj(key)"
    ],
    0
  ],
  [
    "How many times does for(let i=0;i<4;i++) run?",
    [
      "4",
      "3",
      "5",
      "0"
    ],
    0
  ],
  [
    "What is [1,2,3,4].filter(n=>n>2).map(n=>n*2)?",
    [
      "[6,8]",
      "[2,4]",
      "[1,2,3,4]",
      "[8]"
    ],
    0
  ],
  [
    "document.querySelector('.item') returns what if no item exists?",
    [
      "null",
      "An empty array",
      "0",
      "true"
    ],
    0
  ],
  [
    "Which method appends a newly created li to a ul?",
    [
      "ul.append(li)",
      "li.remove(ul)",
      "ul.querySelector(li)",
      "document.close(li)"
    ],
    0
  ],
  [
    "Which attaches a handler to run later on click?",
    [
      "button.addEventListener('click', handler)",
      "button.addEventListener('click', handler())",
      "button.handler.css",
      "button.click=handler() always"
    ],
    0
  ],
  [
    "A form should calculate without navigating. Which should its submit handler call?",
    [
      "event.preventDefault()",
      "event.remove()",
      "Math.preventDefault()",
      "document.close()"
    ],
    0
  ],
  [
    "A counter reset button should do what?",
    [
      "Set the stored count to its initial value and render it",
      "Change only CSS",
      "Delete the whole HTML file",
      "Add one to the old count"
    ],
    0
  ],
  [
    "What is Math.abs(-3.5)?",
    [
      "3.5",
      "-3.5",
      "3",
      "0"
    ],
    0
  ],
  [
    "What is 2 ** 5?",
    [
      "32",
      "10",
      "25",
      "7"
    ],
    0
  ],
  [
    "Which expression computes sin of 90 degrees correctly?",
    [
      "Math.sin(90*Math.PI/180)",
      "Math.sin(90)",
      "Math.sin(90*180/Math.PI)",
      "Math.sin(Math.PI/180)"
    ],
    0
  ],
  [
    "What is Math.log10(100)?",
    [
      "2",
      "10",
      "100",
      "0"
    ],
    0
  ],
  [
    "Which is correct for factorial(4)?",
    [
      "24",
      "16",
      "4",
      "10"
    ],
    0
  ],
  [
    "A script accesses .textContent on a null element. What is the likely error type?",
    [
      "TypeError",
      "SyntaxError always",
      "CSS error",
      "No error ever"
    ],
    0
  ],
  [
    "Which test is most useful for a square root error case?",
    [
      "sqrt(-1) must produce Error",
      "sqrt(4) must produce 2",
      "sqrt(9) must produce 3",
      "sqrt(0) must produce 0"
    ],
    0
  ],
  [
    "Which numerical test is suitable for 0.1+0.2?",
    [
      "Math.abs(result - 0.3) < 1e-8",
      "result === 0.3 always",
      "String(result) === '0.3' always",
      "result === 0"
    ],
    0
  ],
  [
    "What should a scientific calculator do if an operation produces Infinity?",
    [
      "Display Error",
      "Display Infinity as a successful answer",
      "Reset the browser",
      "Change the operation name"
    ],
    0
  ],
  [
    "Which architecture is best for a calculator?",
    [
      "Labeled HTML controls, CSS layout, validated JS functions and tests",
      "A single eval of all user input",
      "Only CSS rules",
      "Hardcoded result text for every button"
    ],
    0
  ]
];
