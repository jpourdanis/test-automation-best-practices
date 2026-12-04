@epic:UI_Components
@feature:Color_Picker
Feature: Add Color Picker Modal
  As a user
  I want to create custom colors in a picker dialog
  So that I can extend the palette with colors of my own

  Background:
    Given I am on the home page

  # ---------------------------------------------------------------------------
  # Opening and closing
  # ---------------------------------------------------------------------------

  @story:Picker_Open @severity:critical @jira:UI-900
  Scenario: Open the picker with its default state
    When I open the color picker
    Then the color picker should be open
    And the color picker title should be "Add a color"
    And the color name field should be empty
    And the color preview should show "#1980E6"

  @story:Picker_Close @severity:normal @jira:UI-901
  Scenario Outline: Close the picker with the <method>
    When I open the color picker
    And I close the color picker with the "<method>"
    Then the color picker should be closed

    Examples:
      | method        |
      | close button  |
      | Cancel button |
      | Escape key    |
      | backdrop      |

  @story:Picker_Close @severity:minor @jira:UI-902
  Scenario: Clicking inside the picker card keeps it open
    When I open the color picker
    And I click inside the color picker card
    Then the color picker should be open

  @story:Picker_Close @severity:minor @jira:UI-903
  Scenario: Reopening the picker discards the previous draft
    When I open the color picker
    And I enter the color name "Draft"
    And I close the color picker with the "Cancel button"
    And I open the color picker
    Then the color name field should be empty

  # ---------------------------------------------------------------------------
  # Name validation (client side, no request is sent)
  # ---------------------------------------------------------------------------

  @story:Name_Validation @severity:critical @jira:UI-910
  Scenario Outline: Reject an invalid color name: <case>
    When I open the color picker
    And I enter the color name "<name>"
    And I submit the color picker
    Then I should see the color picker error '<error>'
    And the color picker should be open

    Examples:
      | case                  | name      | error                            |
      | empty                 |           | Name is required                 |
      | special character     | Ocean!    | Letters, numbers, spaces, + only |
      | hyphen                | Sky-Blue  | Letters, numbers, spaces, + only |
      | duplicate             | Red       | "Red" already exists             |
      | duplicate, lower case | red       | "red" already exists             |
      | duplicate, upper case | TURQUOISE | "TURQUOISE" already exists       |

  @story:Name_Validation @severity:normal @jira:UI-911
  Scenario: Reject a name made only of spaces
    When I open the color picker
    And I enter the color name "   "
    And I submit the color picker
    Then I should see the color picker error "Name is required"
    And the color picker should be open

  @story:Name_Validation @severity:normal @jira:UI-912
  Scenario: The name error clears as soon as the user types
    When I open the color picker
    And I submit the color picker
    And I enter the color name "Ocean"
    Then the color picker should show no field errors

  @story:Name_Validation @severity:minor @jira:UI-913
  Scenario: The name is limited to 24 characters
    When I open the color picker
    And I enter the color name "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123"
    Then the color name field should contain 24 characters

  # ---------------------------------------------------------------------------
  # Hex input, lightness slider and preview stay in sync
  # ---------------------------------------------------------------------------

  @story:Color_Input @severity:normal @jira:UI-920
  Scenario Outline: The preview follows the valid hex value <input>
    When I open the color picker
    And I enter the hex value "<input>"
    Then the color preview should show "<preview>"
    And the color picker should show no field errors

    Examples:
      | input   | preview |
      | #ff0000 | #FF0000 |
      | 00ff00  | #00FF00 |
      | #ABCDEF | #ABCDEF |

  @story:Color_Input @severity:normal @jira:UI-921
  Scenario: An invalid hex value is flagged and blocks submission
    When I open the color picker
    And I enter the hex value "#ff0000"
    And I enter the hex value "#zzz"
    Then I should see the color picker error "Use format #RRGGBB"
    And the color preview should show "#FF0000"
    When I enter the color name "Bad Hex"
    And I submit the color picker
    Then the color picker should be open

  @story:Color_Input @severity:minor @jira:UI-922
  Scenario Outline: The lightness slider at <lightness>% gives <preview>
    When I open the color picker
    And I set the lightness to <lightness>
    Then the color preview should show "<preview>"

    Examples:
      | lightness | preview |
      | 0         | #000000 |
      | 100       | #FFFFFF |

  # ---------------------------------------------------------------------------
  # Submitting (the API is mocked so the shared database is never modified)
  # ---------------------------------------------------------------------------

  @story:Add_Color @severity:critical @jira:UI-930
  Scenario: Add a new color and apply it as the background
    Given the API accepts new colors
    When I open the color picker
    And I enter the color name "Ocean"
    And I enter the hex value "#1e90ff"
    And I submit the color picker
    Then the color picker should be closed
    And the "Ocean" color chip should be visible
    And the active color text should be "#1e90ff"
    And the background color should be "rgb(30, 144, 255)"

  @story:Add_Color @severity:normal @jira:UI-931
  Scenario: Pressing Enter in the name field submits the picker
    Given the API accepts new colors
    When I open the color picker
    And I enter the color name "Ocean"
    And I press Enter in the color name field
    Then the color picker should be closed
    And the "Ocean" color chip should be visible

  @story:Add_Color @severity:normal @jira:UI-932
  Scenario: Surrounding whitespace is trimmed from the name
    Given the API accepts new colors
    When I open the color picker
    And I enter the color name "  Ocean  "
    And I submit the color picker
    Then the color picker should be closed
    And the "Ocean" color chip should be visible

  # ---------------------------------------------------------------------------
  # Server and network failures
  # ---------------------------------------------------------------------------

  @story:Add_Color_Errors @severity:critical @jira:UI-940
  Scenario Outline: Show the server error for HTTP <status> <case>
    Given the API rejects color creation with status <status> and error "<error>"
    When I open the color picker
    And I enter the color name "Mocked"
    And I submit the color picker
    Then I should see the color picker server error '<message>'
    And the color picker should be open

    Examples:
      | case                     | status | error                | message                                   |
      | with an error message    | 409    | Color already exists | Color already exists                      |
      | without an error message | 409    |                      | A color named "Mocked" already exists.    |
      | rate limited             | 429    |                      | Too many requests. Try again in a moment. |
      | server failure           | 500    | boom                 | Server error. Please try again.           |
      | validation failure       | 400    | Invalid hex          | Invalid hex                               |
      | unexpected status        | 418    |                      | Request failed (HTTP 418)                 |

  @story:Add_Color_Errors @severity:critical @jira:UI-941
  Scenario: Show a network error when the API is unreachable
    Given the API is unreachable for color creation
    When I open the color picker
    And I enter the color name "Offline"
    And I submit the color picker
    Then I should see the color picker server error "Network error — could not reach the server."
    And the color picker should be open

  @story:Add_Color_Errors @severity:normal @jira:UI-942
  Scenario: The server error clears when the name is edited
    Given the API rejects color creation with status 500 and error ""
    When I open the color picker
    And I enter the color name "Mocked"
    And I submit the color picker
    Then I should see the color picker server error "Server error. Please try again."
    When I enter the color name "Mocked again"
    Then the color picker server error should not be shown

  # ---------------------------------------------------------------------------
  # In-flight request
  # ---------------------------------------------------------------------------

  @story:Saving_State @severity:normal @jira:UI-950
  Scenario: The picker is locked while the color is saving
    Given the API delays color creation
    When I open the color picker
    And I enter the color name "Slow"
    And I submit the color picker
    Then the color picker submit button should show "Saving…" and be disabled
    And the color picker Cancel button should be disabled
    When I close the color picker with the "Escape key"
    Then the color picker should be open
    When the color creation request completes
    Then the color picker should be closed

  # Known defect: Enter in the name field calls submit() without checking the
  # saving flag, so repeated Enter presses send duplicate POST requests.
  # @fail marks the scenario as an expected failure until the bug is fixed.
  @story:Saving_State @severity:critical @jira:UI-951 @fail
  Scenario: Pressing Enter again while saving does not send a duplicate request
    Given the API delays color creation
    When I open the color picker
    And I enter the color name "Twice"
    And I press Enter in the color name field
    And I press Enter in the color name field
    And I press Enter in the color name field
    Then 1 color creation request should have been sent

  # ---------------------------------------------------------------------------
  # Accessibility and localisation
  # ---------------------------------------------------------------------------

  # Known gap: focus stays on "+ Add color" when the dialog opens.
  # @fail marks the scenario as an expected failure until focus management is added.
  @story:Picker_A11y @severity:normal @jira:UI-960 @fail
  Scenario: Focus moves into the picker when it opens
    When I open the color picker
    Then focus should be inside the color picker

  @story:Picker_i18n @severity:normal @jira:UI-970
  Scenario Outline: The picker is translated to <code>
    When I select the language "<code>"
    And I open the color picker
    Then the color picker title should be "<title>"
    When I submit the color picker
    Then I should see the color picker error "<required>"

    Examples:
      | code | title             | required                   |
      | es   | Añadir un color   | El nombre es obligatorio   |
      | el   | Προσθήκη χρώματος | Το όνομα είναι υποχρεωτικό |
