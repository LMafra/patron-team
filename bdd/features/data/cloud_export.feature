@e2e @smoke
Feature: Cloud export
  Scenario: Enviar backup expects Entrar when signed out
    Given I open Arjen application
    When I click Enviar backup
    Then the Entrar form should be visible
