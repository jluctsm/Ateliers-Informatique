Option Explicit

Public Sub AjouterEleve()
    Dim ws As Worksheet, tbl As ListObject, ligne As ListRow
    Set ws = ThisWorkbook.Worksheets("Élèves")
    Set tbl = ws.ListObjects("ElevesTable")

    For Each ligne In tbl.ListRows
        If Application.WorksheetFunction.CountA(ligne.Range.Cells(1, 1).Resize(1, 3)) = 0 Then
            ws.Activate
            ligne.Range.Cells(1, 1).Select
            Exit Sub
        End If
    Next ligne

    MsgBox "La liste contient déjà 100 élèves. Supprimez une ligne ou ajoutez de nouvelles lignes au tableau.", vbExclamation, "Liste complète"
End Sub

Public Sub SupprimerEleve()
    Dim ws As Worksheet, tbl As ListObject, indexLigne As Long
    Set ws = ThisWorkbook.Worksheets("Élèves")
    Set tbl = ws.ListObjects("ElevesTable")

    If ActiveSheet.Name <> ws.Name Or Intersect(ActiveCell, tbl.DataBodyRange) Is Nothing Then
        MsgBox "Sélectionnez une cellule de la ligne de l'élève à supprimer, puis cliquez à nouveau sur ce bouton.", vbExclamation, "Sélection requise"
        Exit Sub
    End If

    indexLigne = ActiveCell.Row - tbl.DataBodyRange.Row + 1
    If Application.WorksheetFunction.CountA(tbl.ListRows(indexLigne).Range.Cells(1, 1).Resize(1, 3)) = 0 Then
        MsgBox "Cette ligne est déjà vide.", vbInformation, "Aucune suppression"
        Exit Sub
    End If

    If MsgBox("Supprimer définitivement cet élève de la liste ?", vbYesNo + vbQuestion, "Confirmer la suppression") = vbYes Then
        tbl.ListRows(indexLigne).Delete
    End If
End Sub

Public Sub InstallerBoutonsEleves()
    Dim ws As Worksheet, s As Shape
    Set ws = ThisWorkbook.Worksheets("Élèves")

    On Error Resume Next
    ws.Shapes("btnAjouterEleve").Delete
    ws.Shapes("btnSupprimerEleve").Delete
    On Error GoTo 0

    Set s = ws.Shapes.AddShape(5, 470, 26, 145, 26)
    With s
        .Name = "btnAjouterEleve"
        .TextFrame.Characters.Text = "Ajouter un élève"
        .OnAction = "AjouterEleve"
        .Fill.ForeColor.RGB = RGB(91, 155, 213)
        .Line.ForeColor.RGB = RGB(31, 78, 121)
    End With

    Set s = ws.Shapes.AddShape(5, 625, 26, 190, 26)
    With s
        .Name = "btnSupprimerEleve"
        .TextFrame.Characters.Text = "Supprimer l'élève"
        .OnAction = "SupprimerEleve"
        .Fill.ForeColor.RGB = RGB(192, 80, 77)
        .Line.ForeColor.RGB = RGB(156, 0, 6)
    End With
End Sub
