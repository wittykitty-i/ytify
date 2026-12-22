/* @refresh reload */
import { render } from "solid-js/web";
import "./styles/remixicon.css";
import App from "./ytsongx/App";

const root = document.getElementById("root") || document.body;
render(() => <App />, root);
