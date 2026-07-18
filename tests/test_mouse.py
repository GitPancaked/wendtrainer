from pathlib import Path
from time import sleep

from selenium import webdriver
from selenium.webdriver import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.firefox.options import Options


root = Path(__file__).resolve().parents[1]
options = Options()
options.add_argument("-headless")
driver = webdriver.Firefox(options=options)

try:
    driver.set_window_size(900, 1000)
    driver.get((root / "index.html").as_uri())
    sleep(1.2)
    assert driver.find_element(By.ID, "timer").text != "0:00", "timer did not start when the puzzle loaded"
    board = driver.find_element(By.ID, "board")
    cells = board.find_elements(By.CLASS_NAME, "cell")

    # A plain click must visibly select one non-hole tile.
    first_open = next(cell for cell in cells if "hole" not in cell.get_attribute("class"))
    first_open.click()
    assert driver.find_element(By.ID, "current-word").text, "click did not select a letter"
    assert len(driver.find_elements(By.CSS_SELECTOR, ".trail-point")) == 1, "click did not draw its marker"

    # Clear the partial click selection, then drag through a known generated answer.
    driver.find_element(By.ID, "undo").click()
    state = driver.execute_script("return window.__wendTestState()")
    path = state["paths"][0]
    word = state["words"][0]
    cells = board.find_elements(By.CLASS_NAME, "cell")
    actions = ActionChains(driver)
    actions.move_to_element(cells[path[0]]).click_and_hold()
    for index in path[1:]:
        actions.move_to_element(cells[index]).pause(0.12)
    actions.release().perform()
    sleep(0.3)

    solved_rows = driver.find_elements(By.CSS_SELECTOR, ".word-row.solved")
    assert len(solved_rows) == 1, f"drag did not solve {word}; solved rows={len(solved_rows)}"

    # A reversed answer must not be accepted: direction is part of the puzzle.
    reverse_path = state["paths"][1][::-1]
    reverse_word = state["words"][1]
    cells = board.find_elements(By.CLASS_NAME, "cell")
    actions = ActionChains(driver)
    actions.move_to_element(cells[reverse_path[0]]).click_and_hold()
    for index in reverse_path[1:]:
        actions.move_to_element(cells[index]).pause(0.08)
    actions.release().perform()
    sleep(0.2)
    assert len(driver.find_elements(By.CSS_SELECTOR, ".word-row.solved")) == 1, f"reversed {reverse_word} was incorrectly accepted"

    # Exercise the mobile touch handlers with browser-native cancelable events.
    touch_path = state["paths"][2]
    driver.execute_script("""
      const path = arguments[0], board = document.querySelector('#board');
      const rect = board.getBoundingClientRect(), size = Math.sqrt(board.children.length);
      const point = index => ({
        clientX: rect.left + ((index % size) + .5) * rect.width / size,
        clientY: rect.top + (Math.floor(index / size) + .5) * rect.height / size
      });
      const fire = (type, touches) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'touches', { value: touches });
        board.dispatchEvent(event);
      };
      fire('touchstart', [point(path[0])]);
      for (const index of path.slice(1)) fire('touchmove', [point(index)]);
      fire('touchend', []);
    """, touch_path)
    sleep(0.2)
    assert len(driver.find_elements(By.CSS_SELECTOR, ".word-row.solved")) == 2, "touch drag did not solve its answer"
    print(f"PASS mouse, touch, and direction validation; solved {word} via {path}")
finally:
    driver.quit()
