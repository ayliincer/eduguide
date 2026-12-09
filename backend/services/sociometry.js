exports.generateMockAnswers = (studentCount) => {
    const students = Array.from({ length: studentCount }, (_, i) => ({ id: i + 1, name: `Öğrenci ${i + 1}` }));
    const answers = [];

    students.forEach(student => {
        const choices = [];
        while(choices.length < 3) {
            const randomPick = Math.floor(Math.random() * studentCount) + 1;
            if(randomPick !== student.id && !choices.includes(randomPick)) {
                choices.push(randomPick);
            }
        }
        answers.push({
            chooserId: student.id,
            choices: choices
        });
    });

    return answers;
};

exports.analyzeSociometry = (answers) => {
    
    const choiceCounts = {};
    const nodes = [];
    const links = [];

    answers.forEach(ans => {
        if(!choiceCounts[ans.chooserId]) choiceCounts[ans.chooserId] = 0;
        nodes.push({ id: ans.chooserId, group: 1 });
    });

    answers.forEach(ans => {
        ans.choices.forEach(chosen => {
            if(choiceCounts[chosen] === undefined) choiceCounts[chosen] = 0;
            choiceCounts[chosen]++;
            links.push({ source: ans.chooserId, target: chosen, value: 1 });
        });
    });

    const atRiskStudents = [];
    Object.keys(choiceCounts).forEach(studentId => {
        if (choiceCounts[studentId] <= 1) {
            atRiskStudents.push({
                studentId: parseInt(studentId),
                timesChosen: choiceCounts[studentId],
                riskLevel: choiceCounts[studentId] === 0 ? 'High' : 'Medium'
            });
            const nodeIndex = nodes.findIndex(n => n.id === parseInt(studentId));
            if(nodeIndex > -1) {
                nodes[nodeIndex].group = 2;
            }
        }
    });

    return {
        atRiskStudents,
        sociogram: {
            nodes,
            links
        }
    };
};
