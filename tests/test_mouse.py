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
    print(f"PASS click and drag; solved {word} via {path}")
finally:
    driver.quit()
