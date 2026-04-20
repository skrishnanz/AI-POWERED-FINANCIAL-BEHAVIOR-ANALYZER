import { Bar } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function FinanceChart({income, expense}){

const data = {
labels: ["Income", "Expense"],
datasets: [
{
label: "Finance Overview",
data: [income, expense],
backgroundColor: ["green","red"]
}
]
};

return(
<div style={{width:"400px"}}>
<Bar data={data}/>
</div>
)

}

export default FinanceChart;