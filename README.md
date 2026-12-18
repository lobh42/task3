# Taskflow — Thirnex Internship Task 3

A responsive, client-side To-Do List application built with HTML, CSS and vanilla JavaScript.

## Features
- Create, read, edit and delete tasks (CRUD).
- Mark tasks as active or completed.
- Filter by All, Active and Completed.
- Automatically persist tasks with `window.localStorage`.
- Dynamic DOM creation using `document.createElement`.
- Event delegation for task edit, delete and completion actions.
- Responsive layout and accessible labels.

## Run the project
1. Extract the ZIP folder.
2. Open `index.html` in a browser.
3. Add tasks. Refresh the page — your tasks remain saved on that browser/device.

You can also open the folder in VS Code and use the Live Server extension.

## Project structure
```
thirnex_task3_todo/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
└── README.md
```

## Notes
- Data is stored locally in the browser under the key `taskflow-todos-v1`.
- Tasks are not synced between different browsers or devices.
- Clearing browser site data may remove saved tasks.
